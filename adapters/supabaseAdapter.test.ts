// adapters/supabaseAdapter.test.ts
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  SupabaseAdapter,
  createSupabaseAdapter,
  SupabaseAdapterError,
  type SupabaseLike,
} from './supabaseAdapter';
import type { ValidatedPage } from '../core/types/page';

import { validatePage } from '../core/validators/validatePage';

describe('adapters/supabaseAdapter', () => {
  const dummyValidatedPage: ValidatedPage = validatePage({
    schemaVersion: 1,
    globalSettings: {
      colors: [],
      fonts: [],
      typographyPresets: {
        heading: {
          font: { source: 'custom', value: 'sans-serif' },
          size: { desktop: '2rem' },
          weight: 700,
          lineHeight: '1.2',
          letterSpacing: '0',
        },
        body: {
          font: { source: 'custom', value: 'sans-serif' },
          size: { desktop: '1rem' },
          weight: 400,
          lineHeight: '1.5',
          letterSpacing: '0',
        },
        accent: {
          font: { source: 'custom', value: 'sans-serif' },
          size: { desktop: '1rem' },
          weight: 600,
          lineHeight: '1.4',
          letterSpacing: '0',
        },
      },
      layout: {
        containerWidth: 1200,
        sectionGap: '2rem',
        breakpoints: { tablet: 768, mobile: 480 },
      },
      borderRadius: '4px',
    },
    blocks: [],
    seo: {
      title: 'Gym',
      description: 'Desc',
      og: { title: 'Gym', description: 'Desc' },
      jsonLd: [],
    },
  });

  it('throws error if instantiated without client', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(() => new SupabaseAdapter({} as any)).toThrow(SupabaseAdapterError);
  });

  it('load() returns null when record is not found', async () => {
    const mockClient: SupabaseLike = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      }),
    };

    const adapter = createSupabaseAdapter({ client: mockClient });
    const page = await adapter.load();
    expect(page).toBeNull();
  });

  it('load() returns parsed page when data object exists', async () => {
    const mockClient: SupabaseLike = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { data: dummyValidatedPage },
              error: null,
            }),
          }),
        }),
      }),
    };

    const adapter = createSupabaseAdapter({ client: mockClient });
    const page = await adapter.load();
    expect(page).toEqual(dummyValidatedPage);
  });

  it('save() calls upsert with correct payload', async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const mockClient: SupabaseLike = {
      from: vi.fn().mockReturnValue({
        upsert: upsertSpy,
      }),
    };

    const adapter = createSupabaseAdapter({ client: mockClient, pageId: 'page-123' });
    await adapter.save(dummyValidatedPage);

    expect(upsertSpy).toHaveBeenCalledTimes(1);
    const [payload, options] = upsertSpy.mock.calls[0] as [
      Record<string, unknown>,
      { onConflict?: string },
    ];
    expect(payload.id).toBe('page-123');
    expect(payload.data).toEqual(dummyValidatedPage);
    expect(options).toEqual({ onConflict: 'id' });
  });

  it('Enforcer: fails if service_role or createClient is mentioned in adapters, svelte, examples or scripts', () => {
    const rootDir = process.cwd();
    const targetDirs = ['adapters', 'svelte', 'examples', 'scripts'];
    const forbiddenPattern = /\b(service_role|serviceRole|SERVICE_ROLE|createClient)\b/;

    function scanDir(dir: string): string[] {
      const violations: string[] = [];
      const list = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of list) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          violations.push(...scanDir(fullPath));
        } else if (/\.(ts|js|svelte)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
          const content = fs.readFileSync(fullPath, 'utf-8');
          if (forbiddenPattern.test(content)) {
            violations.push(fullPath);
          }
        }
      }
      return violations;
    }

    const allViolations: string[] = [];
    for (const d of targetDirs) {
      const p = path.resolve(rootDir, d);
      if (fs.existsSync(p)) {
        allViolations.push(...scanDir(p));
      }
    }

    expect(allViolations).toEqual([]);
  }, 20000);
});

import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { PageValidationError } from '../../core/validators/validatePage';
import {
  MAX_PAGES_BACKUP_BYTES,
  PAGES_BACKUP_FORMAT,
  PAGES_BACKUP_VERSION,
  PagesBackupInvalidError,
  PagesBackupTooLargeError,
  exportPagesBackupJson,
  importPagesBackupJson,
  type PagesBackupInputEntry,
} from './pageBackup';

function makeEntry(overrides: Partial<PagesBackupInputEntry> = {}): PagesBackupInputEntry {
  return {
    slug: 'home',
    title: 'Home',
    description: 'Main page',
    status: 'draft',
    page: createDefaultPage(createDefaultSettings()),
    ...overrides,
  };
}

describe('svelte/pages/pageBackup', () => {
  it('round-trips pages with metadata, published status and drafts', () => {
    const draftPage = createDefaultPage(createDefaultSettings());
    draftPage.seo.title = 'Draft title';
    const entries = [
      makeEntry({
        slug: 'home',
        title: 'Home',
        status: 'published',
        draft: draftPage,
      }),
      makeEntry({
        slug: 'about',
        title: 'About',
        description: 'Second page',
        status: 'draft',
      }),
    ];
    const json = exportPagesBackupJson(entries, '2026-12-17T15:00:00.000Z');
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(parsed['format']).toBe(PAGES_BACKUP_FORMAT);
    expect(parsed['version']).toBe(PAGES_BACKUP_VERSION);
    expect(parsed['exportedAt']).toBe('2026-12-17T15:00:00.000Z');
    expect(json).toContain('"schemaVersion": 1');

    const imported = importPagesBackupJson(json);
    expect(imported).toHaveLength(2);
    expect(imported[0]).toMatchObject({
      slug: 'home',
      title: 'Home',
      description: 'Main page',
      status: 'published',
    });
    expect(imported[0]?.draft?.seo.title).toBe('Draft title');
    expect(imported[1]).toMatchObject({ slug: 'about', status: 'draft' });
    expect(imported[1]?.draft).toBeUndefined();
  });

  it('fails closed for malformed, unsupported or duplicated backups', () => {
    expect(() => importPagesBackupJson('{bad')).toThrow(PagesBackupInvalidError);
    expect(() => importPagesBackupJson('[]')).toThrow(PagesBackupInvalidError);

    const valid = JSON.parse(exportPagesBackupJson([makeEntry()])) as Record<string, unknown>;
    expect(() => importPagesBackupJson(JSON.stringify({ ...valid, format: 'other' }))).toThrow(
      PagesBackupInvalidError,
    );
    expect(() => importPagesBackupJson(JSON.stringify({ ...valid, version: 2 }))).toThrow(
      PagesBackupInvalidError,
    );
    expect(() => importPagesBackupJson(JSON.stringify({ ...valid, pages: [] }))).toThrow(
      PagesBackupInvalidError,
    );
    expect(() =>
      importPagesBackupJson(JSON.stringify({ ...valid, exportedAt: 'not-a-date' })),
    ).toThrow(PagesBackupInvalidError);

    const duplicate = [makeEntry(), makeEntry()];
    expect(() => exportPagesBackupJson(duplicate)).toThrow(PagesBackupInvalidError);

    const invalidSlug = [makeEntry({ slug: 'Bad Slug' })];
    expect(() => exportPagesBackupJson(invalidSlug)).toThrow(PagesBackupInvalidError);

    const controlTitle = [makeEntry({ title: 'Home\u0000' })];
    expect(() => exportPagesBackupJson(controlTitle)).toThrow(PagesBackupInvalidError);
  });

  it('validates every page and draft with validatePage', () => {
    const badPage = createDefaultPage(createDefaultSettings()) as unknown as Record<
      string,
      unknown
    >;
    badPage['schemaVersion'] = 999;
    const entries = [makeEntry({ page: badPage as never })];
    expect(() => exportPagesBackupJson(entries)).toThrow(PageValidationError);

    const valid = JSON.parse(exportPagesBackupJson([makeEntry()])) as {
      pages: Array<Record<string, unknown>>;
    };
    const raw = JSON.stringify({
      ...valid,
      pages: [{ ...valid.pages[0], page: { schemaVersion: 999 } }],
    });
    expect(() => importPagesBackupJson(raw)).toThrow(PageValidationError);
  });

  it('rejects oversized backups before parsing and accepts the exact byte limit', () => {
    const tooLarge = 'x'.repeat(MAX_PAGES_BACKUP_BYTES + 1);
    expect(() => importPagesBackupJson(tooLarge)).toThrow(PagesBackupTooLargeError);
    expect(() => importPagesBackupJson(tooLarge)).not.toThrow(SyntaxError);

    const multibyte = 'á'.repeat(MAX_PAGES_BACKUP_BYTES / 2 + 1);
    expect(multibyte.length).toBeLessThan(MAX_PAGES_BACKUP_BYTES);
    expect(() => importPagesBackupJson(multibyte)).toThrow(PagesBackupTooLargeError);

    const json = exportPagesBackupJson([makeEntry()]);
    const baseBytes = new TextEncoder().encode(json).byteLength;
    const exact = ' '.repeat(MAX_PAGES_BACKUP_BYTES - baseBytes) + json;
    expect(importPagesBackupJson(exact)).toHaveLength(1);
  });

  it('rejects empty exports and too many pages', () => {
    expect(() => exportPagesBackupJson([])).toThrow(PagesBackupInvalidError);
    const tooMany = Array.from({ length: 201 }, (_, index) => makeEntry({ slug: `page-${index}` }));
    expect(() => exportPagesBackupJson(tooMany)).toThrow(PagesBackupInvalidError);
  });
});

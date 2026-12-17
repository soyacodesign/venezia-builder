import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { PageValidationError } from '../../core/validators/validatePage';
import {
  MAX_PAGES_BACKUP_BYTES,
  MAX_PAGES_BACKUP_VERSIONS_PER_PAGE,
  PAGES_BACKUP_FORMAT,
  PAGES_BACKUP_VERSION,
  PagesBackupInvalidError,
  PagesBackupTooLargeError,
  exportPagesBackupJson,
  importPagesBackupJson,
  type PagesBackupInputEntry,
  type PagesBackupInputVersion,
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

function makeVersion(
  overrides: Partial<PagesBackupInputVersion> & { id?: string } = {},
): PagesBackupInputVersion {
  const { id, ...rest } = overrides;
  const page = createDefaultPage(createDefaultSettings());
  page.seo.title = 'Version page';
  return {
    info: {
      id: id ?? 'v1',
      createdAt: '2026-12-01T10:00:00.000Z',
      status: 'published',
      label: ' First ',
      blockCount: 0,
    },
    page,
    ...rest,
  };
}

describe('svelte/pages/pageBackup', () => {
  it('round-trips pages with metadata, published status, drafts and versions', () => {
    const draftPage = createDefaultPage(createDefaultSettings());
    draftPage.seo.title = 'Draft title';
    const secondVersion = makeVersion({ id: 'v0' });
    secondVersion.info = {
      id: 'v0',
      createdAt: '2026-11-30T10:00:00.000Z',
      status: 'published',
      blockCount: 0,
    };
    const entries = [
      makeEntry({
        slug: 'home',
        title: 'Home',
        status: 'published',
        draft: draftPage,
        versions: [makeVersion({ id: 'v1' }), secondVersion],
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
    expect(parsed['version']).toBe(2);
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
    expect(imported[0]?.versions?.map((version) => version.info.id)).toEqual(['v1', 'v0']);
    expect(imported[0]?.versions?.[0]?.info.label).toBe('First');
    expect(imported[0]?.versions?.[0]?.page.seo.title).toBe('Version page');
    expect(imported[0]?.versions?.[1]?.info.label).toBeUndefined();
    expect(imported[1]).toMatchObject({ slug: 'about', status: 'draft' });
    expect(imported[1]?.draft).toBeUndefined();
    expect(imported[1]?.versions).toBeUndefined();
  });

  it('imports legacy version 1 backups without version history', () => {
    const json = exportPagesBackupJson([
      makeEntry({ status: 'published', versions: [makeVersion()] }),
    ]);
    const parsed = JSON.parse(json) as { version: number; pages: Array<Record<string, unknown>> };
    parsed.version = 1;
    delete parsed.pages[0]?.['versions'];
    const imported = importPagesBackupJson(JSON.stringify(parsed));
    expect(imported).toHaveLength(1);
    expect(imported[0]?.versions).toBeUndefined();
    expect(imported[0]?.status).toBe('published');
  });

  it('fails closed for malformed, unsupported or duplicated backups', () => {
    expect(() => importPagesBackupJson('{bad')).toThrow(PagesBackupInvalidError);
    expect(() => importPagesBackupJson('[]')).toThrow(PagesBackupInvalidError);

    const valid = JSON.parse(exportPagesBackupJson([makeEntry()])) as Record<string, unknown>;
    expect(() => importPagesBackupJson(JSON.stringify({ ...valid, format: 'other' }))).toThrow(
      PagesBackupInvalidError,
    );
    expect(() => importPagesBackupJson(JSON.stringify({ ...valid, version: 3 }))).toThrow(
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
    const badVersion = makeVersion();
    badVersion.page = badPage as never;
    expect(() => exportPagesBackupJson([makeEntry({ versions: [badVersion] })])).toThrow(
      PageValidationError,
    );

    const valid = JSON.parse(exportPagesBackupJson([makeEntry()])) as {
      pages: Array<Record<string, unknown>>;
    };
    const raw = JSON.stringify({
      ...valid,
      pages: [{ ...valid.pages[0], page: { schemaVersion: 999 } }],
    });
    expect(() => importPagesBackupJson(raw)).toThrow(PageValidationError);
  });

  it('validates version metadata and rejects duplicate version ids', () => {
    expect(() =>
      exportPagesBackupJson([
        makeEntry({ versions: [makeVersion({ id: 'v1' }), makeVersion({ id: 'v1' })] }),
      ]),
    ).toThrow(PagesBackupInvalidError);

    const valid = JSON.parse(exportPagesBackupJson([makeEntry({ versions: [makeVersion()] })])) as {
      pages: Array<{ versions: Array<{ info: Record<string, unknown> }> }>;
    };
    const badCases: Array<(info: Record<string, unknown>) => void> = [
      (info) => delete info['id'],
      (info) => (info['id'] = 'x'.repeat(129)),
      (info) => (info['createdAt'] = 'not-a-date'),
      (info) => (info['status'] = 'archived'),
      (info) => (info['label'] = '   '),
      (info) => (info['label'] = 'x'.repeat(81)),
      (info) => (info['blockCount'] = -1),
    ];
    for (const mutate of badCases) {
      const copy = JSON.parse(JSON.stringify(valid)) as typeof valid;
      const info = copy.pages[0]?.versions[0]?.info;
      expect(info).toBeDefined();
      if (info) mutate(info);
      expect(() => importPagesBackupJson(JSON.stringify(copy))).toThrow(PagesBackupInvalidError);
    }

    const tooMany = Array.from({ length: MAX_PAGES_BACKUP_VERSIONS_PER_PAGE + 1 }, (_, index) =>
      makeVersion({ id: `v-${index}` }),
    );
    expect(() => exportPagesBackupJson([makeEntry({ versions: tooMany })])).toThrow(
      PagesBackupInvalidError,
    );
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

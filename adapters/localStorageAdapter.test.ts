// adapters/localStorageAdapter.test.ts
import { describe, it, expect, vi } from 'vitest';
import {
  LocalStorageAdapter,
  StorageQuotaError,
  StorageReadError,
  StorageUnavailableError,
  type StorageLike,
} from './localStorageAdapter';
import type { ValidatedPage } from '../core/types/page';
import { MAX_VERSION_LABEL_LENGTH } from '../core/storage/versionedAdapter';

class MockStorage implements StorageLike {
  private store: Map<string, string> = new Map();
  public throwOnGet = false;
  public throwOnSet = false;
  public throwQuotaOnSet = false;
  public quotaKeyPrefix: string | null = null;

  getItem(key: string): string | null {
    if (this.throwOnGet) throw new Error('Simulated read failure');
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (
      this.throwQuotaOnSet ||
      (this.quotaKeyPrefix !== null && key.startsWith(this.quotaKeyPrefix))
    ) {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    }
    if (this.throwOnSet) throw new Error('Simulated write failure');
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  keys(): string[] {
    return [...this.store.keys()];
  }
}

describe('adapters/localStorageAdapter', () => {
  const dummyValidatedPage = {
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
      title: 'Test',
      description: 'Desc',
      og: { title: 'Test', description: 'Desc' },
      jsonLd: [],
    },
  } as unknown as ValidatedPage;

  it('load devuelve null si la clave no existe o está vacía', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock });
    const res = await adapter.load();
    expect(res).toBeNull();
  });

  it('roundtrip save(ValidatedPage) -> load devuelve la misma estructura', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock });

    await adapter.save(dummyValidatedPage);
    const loaded = await adapter.load();

    expect(loaded).toEqual(dummyValidatedPage);
  });

  it('JSON corrupto lanza StorageReadError y no borra el dato original', async () => {
    const mock = new MockStorage();
    mock.setItem('venezia_saved_page', '{ bad_json: ... ');
    const adapter = new LocalStorageAdapter({ storage: mock });

    await expect(adapter.load()).rejects.toThrow(StorageReadError);
    expect(mock.getItem('venezia_saved_page')).toBe('{ bad_json: ... ');
  });

  it('JSON que no es objeto lanza StorageReadError', async () => {
    const mock = new MockStorage();
    mock.setItem('venezia_saved_page', '"just a string"');
    const adapter = new LocalStorageAdapter({ storage: mock });

    await expect(adapter.load()).rejects.toThrow(StorageReadError);
  });

  it('storage no disponible lanza StorageUnavailableError (sin crash)', async () => {
    const adapter = new LocalStorageAdapter();
    // En entorno node donde no se inyectó storage ni existe window.localStorage
    await expect(adapter.load()).rejects.toThrow(StorageUnavailableError);
    await expect(adapter.save(dummyValidatedPage)).rejects.toThrow(StorageUnavailableError);
  });

  it('fallo al leer o escribir lanza StorageUnavailableError tipado', async () => {
    const mock = new MockStorage();
    mock.throwOnGet = true;
    const adapter = new LocalStorageAdapter({ storage: mock });

    await expect(adapter.load()).rejects.toThrow(StorageUnavailableError);

    mock.throwOnGet = false;
    mock.throwOnSet = true;
    const writeError = await adapter.save(dummyValidatedPage).catch((err: unknown) => err);
    expect(writeError).toBeInstanceOf(StorageUnavailableError);
    expect(writeError).not.toBeInstanceOf(StorageQuotaError);
  });

  it('no expone ni loguea contenido del usuario en consola ni en mensajes de error', async () => {
    const spyWarn = vi.spyOn(console, 'warn');
    const spyError = vi.spyOn(console, 'error');
    const spyLog = vi.spyOn(console, 'log');

    const secretPayload = 'super_secret_user_private_data_123';
    const mock = new MockStorage();
    mock.setItem('venezia_saved_page', `{ "secret": "${secretPayload}", bad_syntax `);

    const adapter = new LocalStorageAdapter({ storage: mock });

    await expect(adapter.load()).rejects.toThrow(StorageReadError);

    const error = await adapter.load().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain(secretPayload);

    expect(spyWarn).not.toHaveBeenCalled();
    expect(spyError).not.toHaveBeenCalled();
    expect(spyLog).not.toHaveBeenCalled();

    spyWarn.mockRestore();
    spyError.mockRestore();
    spyLog.mockRestore();
  });

  it('keeps drafts separate from the published page', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await adapter.saveDraft(dummyValidatedPage);

    expect(await adapter.loadDraft()).toEqual(dummyValidatedPage);
    expect(await adapter.load()).toBeNull();
  });

  it('publishes the page and stores a restorable version', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await adapter.saveDraft(dummyValidatedPage);
    await adapter.publish(dummyValidatedPage);

    expect(await adapter.load()).toEqual(dummyValidatedPage);
    expect(await adapter.loadDraft()).toBeNull();

    const versions = await adapter.listVersions();
    expect(versions).toHaveLength(1);
    expect(versions[0]?.status).toBe('published');

    const restored = await adapter.loadVersion(versions[0]!.id);
    expect(restored).toEqual(dummyValidatedPage);
  });

  it('returns null for an unknown version', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await expect(adapter.loadVersion('missing')).resolves.toBeNull();
  });

  it('prunes history to maxVersions and deletes individual versions', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({
      storage: mock,
      key: 'pages',
      maxVersions: 2,
    });

    await adapter.publish(dummyValidatedPage);
    await adapter.publish(dummyValidatedPage);
    await adapter.publish(dummyValidatedPage);

    const versions = await adapter.listVersions();
    expect(versions).toHaveLength(2);

    await adapter.deleteVersion(versions[0]!.id);
    expect(await adapter.listVersions()).toHaveLength(1);
  });

  it('normalizes fractional and invalid maxVersions values', async () => {
    const fractionalMock = new MockStorage();
    const fractional = new LocalStorageAdapter({
      storage: fractionalMock,
      key: 'pages',
      maxVersions: 2.4,
    });
    await fractional.publish(dummyValidatedPage);
    await fractional.publish(dummyValidatedPage);
    await fractional.publish(dummyValidatedPage);
    expect(await fractional.listVersions()).toHaveLength(2);

    const invalidMock = new MockStorage();
    const invalid = new LocalStorageAdapter({
      storage: invalidMock,
      key: 'pages',
      maxVersions: Number.NaN,
    });
    for (let index = 0; index < 21; index += 1) {
      await invalid.publish(dummyValidatedPage);
    }
    expect(await invalid.listVersions()).toHaveLength(20);
  });

  it('stores version metadata in an index and snapshots under separate keys', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await adapter.publish(dummyValidatedPage);

    const rawIndex = mock.getItem('pages:versions');
    expect(rawIndex).not.toBeNull();
    const index = JSON.parse(rawIndex!) as Array<Record<string, unknown>>;
    expect(index).toHaveLength(1);
    expect(index[0]).not.toHaveProperty('page');
    expect(typeof index[0]?.['id']).toBe('string');

    const snapshotKey = `pages:version:${String(index[0]?.['id'])}`;
    expect(mock.getItem(snapshotKey)).not.toBeNull();
    expect(JSON.parse(mock.getItem(snapshotKey)!)).toEqual(dummyValidatedPage);
  });

  it('lists versions without parsing snapshots and loads snapshots on demand', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.publish(dummyValidatedPage);
    const [version] = await adapter.listVersions();

    mock.setItem(`pages:version:${version!.id}`, '{ broken snapshot');

    await expect(adapter.listVersions()).resolves.toEqual([version]);
    await expect(adapter.loadVersion(version!.id)).rejects.toThrow(StorageReadError);
  });

  it('migrates legacy inline version snapshots to the index plus snapshot format', async () => {
    const mock = new MockStorage();
    const legacyInfo = {
      id: 'legacy-1',
      createdAt: '2026-12-15T10:00:00.000Z',
      status: 'published' as const,
      blockCount: 0,
      label: 'Legacy launch',
    };
    mock.setItem(
      'pages:versions',
      JSON.stringify([{ info: legacyInfo, page: dummyValidatedPage }]),
    );
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    const versions = await adapter.listVersions();

    expect(versions).toEqual([legacyInfo]);
    const migratedIndex = JSON.parse(mock.getItem('pages:versions')!) as unknown[];
    expect(migratedIndex).toEqual([legacyInfo]);
    expect(mock.getItem('pages:version:legacy-1')).not.toBeNull();
    expect(await adapter.loadVersion('legacy-1')).toEqual(dummyValidatedPage);
  });

  it('keeps the legacy version index intact when migration cannot write', async () => {
    const mock = new MockStorage();
    const legacyInfo = {
      id: 'legacy-1',
      createdAt: '2026-12-15T10:00:00.000Z',
      status: 'published' as const,
    };
    const legacyPayload = JSON.stringify([{ info: legacyInfo, page: dummyValidatedPage }]);
    mock.setItem('pages:versions', legacyPayload);
    mock.throwOnSet = true;
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await expect(adapter.listVersions()).rejects.toThrow(StorageUnavailableError);
    expect(mock.getItem('pages:versions')).toBe(legacyPayload);
  });

  it('deletes both the index entry and the snapshot key', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.publish(dummyValidatedPage);
    const [version] = await adapter.listVersions();

    await adapter.deleteVersion(version!.id);

    expect(await adapter.listVersions()).toEqual([]);
    expect(mock.getItem(`pages:version:${version!.id}`)).toBeNull();
  });

  it('removes pruned snapshots when retention trims history', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({
      storage: mock,
      key: 'pages',
      maxVersions: 2,
    });
    const ids: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      await adapter.publish(dummyValidatedPage);
      const [latest] = await adapter.listVersions();
      ids.push(latest!.id);
    }

    expect(mock.getItem(`pages:version:${ids[0]}`)).toBeNull();
    expect(mock.getItem(`pages:version:${ids[1]}`)).not.toBeNull();
    expect(mock.getItem(`pages:version:${ids[2]}`)).not.toBeNull();
  });

  it('renames a version label without rewriting its snapshot', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.publish(dummyValidatedPage);
    const [version] = await adapter.listVersions();
    const snapshotBefore = mock.getItem(`pages:version:${version!.id}`);

    await adapter.renameVersion(version!.id, '  Launch version  ');

    const [renamed] = await adapter.listVersions();
    expect(renamed?.label).toBe('Launch version');
    expect(mock.getItem(`pages:version:${version!.id}`)).toBe(snapshotBefore);
    expect(await adapter.loadVersion(version!.id)).toEqual(dummyValidatedPage);

    await adapter.renameVersion(version!.id, 'x'.repeat(MAX_VERSION_LABEL_LENGTH + 10));
    const [longLabel] = await adapter.listVersions();
    expect(longLabel?.label).toHaveLength(MAX_VERSION_LABEL_LENGTH);

    await adapter.renameVersion(version!.id, '   ');
    const [cleared] = await adapter.listVersions();
    expect(cleared?.label).toBeUndefined();
    expect(cleared && 'label' in cleared).toBe(false);
  });

  it('ignores renames for unknown versions', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    await expect(adapter.renameVersion('missing', 'Label')).resolves.toBeUndefined();
    expect(await adapter.listVersions()).toEqual([]);
  });

  it('reports quota failures with a typed error and preserves stored data', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.save(dummyValidatedPage);
    await adapter.saveDraft(dummyValidatedPage);
    const changedPage = {
      ...dummyValidatedPage,
      seo: { ...dummyValidatedPage.seo, title: 'Changed' },
    } as ValidatedPage;

    mock.throwQuotaOnSet = true;
    const pageError = await adapter.save(changedPage).catch((err: unknown) => err);
    expect(pageError).toBeInstanceOf(StorageQuotaError);
    expect(pageError).toBeInstanceOf(StorageUnavailableError);
    expect((pageError as Error).name).toBe('StorageQuotaError');
    expect((pageError as Error).message).toMatch(/quota/i);
    expect((await adapter.load())?.seo.title).toBe('Test');

    const draftError = await adapter.saveDraft(changedPage).catch((err: unknown) => err);
    expect(draftError).toBeInstanceOf(StorageQuotaError);
    expect((await adapter.loadDraft())?.seo.title).toBe('Test');
  });

  it('keeps existing versions and draft when a new snapshot exceeds quota', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages', maxVersions: 2 });
    await adapter.publish(dummyValidatedPage);
    const [first] = await adapter.listVersions();
    await adapter.saveDraft(dummyValidatedPage);
    const keysBefore = mock.keys().sort();
    const changedPage = {
      ...dummyValidatedPage,
      seo: { ...dummyValidatedPage.seo, title: 'Changed' },
    } as ValidatedPage;

    mock.quotaKeyPrefix = 'pages:version:';
    const error = await adapter.publish(changedPage).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(StorageQuotaError);
    expect(await adapter.listVersions()).toEqual([first]);
    expect(await adapter.loadVersion(first!.id)).toEqual(dummyValidatedPage);
    expect((await adapter.load())?.seo.title).toBe('Test');
    expect(await adapter.loadDraft()).toEqual(dummyValidatedPage);
    expect(mock.keys().sort()).toEqual(keysBefore);
  });

  it('rolls back a first publish when storing its version snapshot exceeds quota', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });

    mock.quotaKeyPrefix = 'pages:version:';
    const error = await adapter.publish(dummyValidatedPage).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(StorageQuotaError);
    expect(await adapter.load()).toBeNull();
    expect(await adapter.listVersions()).toEqual([]);
    expect(mock.keys()).toEqual([]);
  });

  it('removes the new snapshot if writing the version index exceeds quota', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.publish(dummyValidatedPage);
    const [first] = await adapter.listVersions();
    const keysBefore = mock.keys().sort();

    mock.quotaKeyPrefix = 'pages:versions';
    const error = await adapter.publish(dummyValidatedPage).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(StorageQuotaError);
    expect(await adapter.listVersions()).toEqual([first]);
    expect(await adapter.loadVersion(first!.id)).toEqual(dummyValidatedPage);
    expect(mock.keys().sort()).toEqual(keysBefore);
  });

  it('keeps the previous label and legacy history when quota interrupts updates', async () => {
    const mock = new MockStorage();
    const adapter = new LocalStorageAdapter({ storage: mock, key: 'pages' });
    await adapter.publish(dummyValidatedPage);
    const [version] = await adapter.listVersions();

    mock.quotaKeyPrefix = 'pages:versions';
    const renameError = await adapter
      .renameVersion(version!.id, 'Lost label')
      .catch((err: unknown) => err);
    expect(renameError).toBeInstanceOf(StorageQuotaError);
    const [unchanged] = await adapter.listVersions();
    expect(unchanged?.label).toBeUndefined();

    mock.quotaKeyPrefix = null;
    const legacyInfo = {
      id: 'legacy-1',
      createdAt: '2026-12-15T10:00:00.000Z',
      status: 'published' as const,
    };
    const legacyPayload = JSON.stringify([{ info: legacyInfo, page: dummyValidatedPage }]);
    mock.setItem('pages:versions', legacyPayload);
    mock.quotaKeyPrefix = 'pages:version:';
    const migrationError = await adapter.listVersions().catch((err: unknown) => err);

    expect(migrationError).toBeInstanceOf(StorageQuotaError);
    expect(mock.getItem('pages:versions')).toBe(legacyPayload);
  });
});

// adapters/localStorageAdapter.test.ts
import { describe, it, expect, vi } from 'vitest';
import {
  LocalStorageAdapter,
  StorageReadError,
  StorageUnavailableError,
  type StorageLike,
} from './localStorageAdapter';
import type { ValidatedPage } from '../core/types/page';

class MockStorage implements StorageLike {
  private store: Map<string, string> = new Map();
  public throwOnGet = false;
  public throwOnSet = false;

  getItem(key: string): string | null {
    if (this.throwOnGet) throw new Error('Simulated read failure');
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw new Error('QuotaExceededError');
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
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
    await expect(adapter.save(dummyValidatedPage)).rejects.toThrow(StorageUnavailableError);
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
});

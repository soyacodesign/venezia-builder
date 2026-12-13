// adapters/localStorageAdapter.ts
import type { StorageAdapter } from '../core/storage/adapter.js';
import type { SavedPage, ValidatedPage } from '../core/types/page.js';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class StorageReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageReadError';
  }
}

export class StorageUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageUnavailableError';
  }
}

export interface LocalStorageAdapterOptions {
  storage?: StorageLike;
  key?: string;
}

export class LocalStorageAdapter implements StorageAdapter {
  private readonly storage: StorageLike | null;
  private readonly key: string;

  constructor(options: LocalStorageAdapterOptions = {}) {
    this.key = options.key ?? 'venezia_saved_page';
    if (options.storage) {
      this.storage = options.storage;
    } else if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      try {
        this.storage = (globalThis as unknown as { localStorage: StorageLike }).localStorage;
      } catch {
        this.storage = null;
      }
    } else {
      this.storage = null;
    }
  }

  async load(): Promise<SavedPage | null> {
    if (!this.storage) {
      throw new StorageUnavailableError('localStorage is not available in the current environment');
    }

    let raw: string | null;
    try {
      raw = this.storage.getItem(this.key);
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to access storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }

    if (raw === null || raw.trim() === '') {
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new StorageReadError('Stored data is corrupted and cannot be parsed as JSON');
    }

    if (typeof parsed !== 'object' || parsed === null) {
      throw new StorageReadError('Stored page payload is not a valid object');
    }

    return parsed as SavedPage;
  }

  async save(validated: ValidatedPage): Promise<void> {
    if (!this.storage) {
      throw new StorageUnavailableError('localStorage is not available in the current environment');
    }

    try {
      const serialized = JSON.stringify(validated);
      this.storage.setItem(this.key, serialized);
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to write to storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }
}

export function createLocalStorageAdapter(
  options?: LocalStorageAdapterOptions,
): LocalStorageAdapter {
  return new LocalStorageAdapter(options);
}

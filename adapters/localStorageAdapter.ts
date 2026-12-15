// adapters/localStorageAdapter.ts
import type { SavedPage, ValidatedPage } from '../core/types/page.js';
import type {
  PageVersionInfo,
  PageVersionStatus,
  VersionedStorageAdapter,
} from '../core/storage/versionedAdapter.js';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredVersion {
  info: PageVersionInfo;
  page: SavedPage;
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
  maxVersions?: number;
}

function countBlocks(blocks: SavedPage['blocks']): number {
  let total = 0;
  for (const block of blocks) {
    total += 1;
    if (block.children?.length) total += countBlocks(block.children);
  }
  return total;
}

export class LocalStorageAdapter implements VersionedStorageAdapter {
  private readonly storage: StorageLike | null;
  private readonly key: string;
  private readonly maxVersions: number;

  constructor(options: LocalStorageAdapterOptions = {}) {
    this.key = options.key ?? 'venezia_saved_page';
    const requestedMaxVersions = options.maxVersions ?? 20;
    this.maxVersions = Number.isFinite(requestedMaxVersions)
      ? Math.min(100, Math.max(1, Math.round(requestedMaxVersions)))
      : 20;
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

  private get draftKey(): string {
    return `${this.key}:draft`;
  }

  private get versionsKey(): string {
    return `${this.key}:versions`;
  }

  private requireStorage(): StorageLike {
    if (!this.storage) {
      throw new StorageUnavailableError('localStorage is not available in the current environment');
    }
    return this.storage;
  }

  private readPage(key: string): SavedPage | null {
    const storage = this.requireStorage();

    let raw: string | null;
    try {
      raw = storage.getItem(key);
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

  private writePage(key: string, page: SavedPage): void {
    const storage = this.requireStorage();
    try {
      storage.setItem(key, JSON.stringify(page));
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to write to storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }

  private readVersions(): StoredVersion[] {
    const storage = this.requireStorage();
    let raw: string | null;
    try {
      raw = storage.getItem(this.versionsKey);
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to access storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
    if (raw === null || raw.trim() === '') return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new StorageReadError('Stored version history is corrupted');
    }
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((entry): entry is StoredVersion => {
      if (typeof entry !== 'object' || entry === null) return false;
      const record = entry as Record<string, unknown>;
      const info = record['info'];
      const page = record['page'];
      return (
        typeof info === 'object' &&
        info !== null &&
        typeof page === 'object' &&
        page !== null &&
        typeof (info as Record<string, unknown>)['id'] === 'string' &&
        typeof (info as Record<string, unknown>)['createdAt'] === 'string'
      );
    });
  }

  private appendVersion(page: SavedPage, status: PageVersionStatus): void {
    const storage = this.requireStorage();
    const versions = this.readVersions();
    const info: PageVersionInfo = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `version-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status,
      blockCount: countBlocks(page.blocks),
    };
    const next = [{ info, page }, ...versions].slice(0, this.maxVersions);
    try {
      storage.setItem(this.versionsKey, JSON.stringify(next));
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to write version history: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }

  async load(): Promise<SavedPage | null> {
    return this.readPage(this.key);
  }

  async loadDraft(): Promise<SavedPage | null> {
    return this.readPage(this.draftKey);
  }

  async save(validated: ValidatedPage): Promise<void> {
    this.writePage(this.key, validated);
  }

  async saveDraft(validated: ValidatedPage): Promise<void> {
    this.writePage(this.draftKey, validated);
  }

  async publish(validated: ValidatedPage): Promise<void> {
    this.writePage(this.key, validated);
    this.appendVersion(validated, 'published');
    try {
      this.requireStorage().removeItem(this.draftKey);
    } catch {
      // A stale draft is harmless; publishing already succeeded.
    }
  }

  async listVersions(): Promise<PageVersionInfo[]> {
    return this.readVersions().map((entry) => entry.info);
  }

  async loadVersion(id: string): Promise<SavedPage | null> {
    return this.readVersions().find((entry) => entry.info.id === id)?.page ?? null;
  }

  async deleteVersion(id: string): Promise<void> {
    const storage = this.requireStorage();
    const versions = this.readVersions();
    const next = versions.filter((entry) => entry.info.id !== id);
    if (next.length === versions.length) return;
    try {
      storage.setItem(this.versionsKey, JSON.stringify(next));
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to write version history: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }
}

export function createLocalStorageAdapter(
  options?: LocalStorageAdapterOptions,
): LocalStorageAdapter {
  return new LocalStorageAdapter(options);
}

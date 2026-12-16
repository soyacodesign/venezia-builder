// adapters/localStorageAdapter.ts
import type { SavedPage, ValidatedPage } from '../core/types/page.js';
import {
  MAX_VERSION_LABEL_LENGTH,
  type PageVersionInfo,
  type PageVersionStatus,
  type VersionedStorageAdapter,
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

export class StorageQuotaError extends StorageUnavailableError {
  constructor(message = 'Storage quota exceeded') {
    super(message);
    this.name = 'StorageQuotaError';
  }
}

export interface LocalStorageAdapterOptions {
  storage?: StorageLike;
  key?: string;
  maxVersions?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isQuotaExceededError(err: unknown): boolean {
  if (typeof err === 'string') return /quota/i.test(err);
  if (!isRecord(err)) return false;
  const name = typeof err['name'] === 'string' ? err['name'] : '';
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') return true;
  if (err['code'] === 22 || err['code'] === 1014) return true;
  const message = typeof err['message'] === 'string' ? err['message'] : '';
  return /quota/i.test(message);
}

function toStorageWriteError(
  err: unknown,
  quotaMessage: string,
  failurePrefix: string,
): StorageUnavailableError {
  if (isQuotaExceededError(err)) {
    return new StorageQuotaError(quotaMessage);
  }
  return new StorageUnavailableError(
    `${failurePrefix}: ${err instanceof Error ? err.message : 'unknown error'}`,
  );
}

function isVersionInfo(value: unknown): value is PageVersionInfo {
  if (!isRecord(value)) return false;
  return typeof value['id'] === 'string' && typeof value['createdAt'] === 'string';
}

function isStoredVersion(value: unknown): value is StoredVersion {
  if (!isRecord(value)) return false;
  const info = value['info'];
  const page = value['page'];
  return isVersionInfo(info) && isRecord(page);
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

  private versionKey(id: string): string {
    return `${this.key}:version:${id}`;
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
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while writing the page.',
        'Failed to write to storage',
      );
    }
  }

  private writeSnapshot(key: string, page: SavedPage): void {
    const storage = this.requireStorage();
    try {
      storage.setItem(key, JSON.stringify(page));
    } catch (err) {
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while saving a new version; existing versions were kept.',
        'Failed to write version snapshot',
      );
    }
  }

  private migrateLegacyVersions(storage: StorageLike, entries: unknown[]): PageVersionInfo[] {
    const infos: PageVersionInfo[] = [];
    try {
      for (const entry of entries) {
        if (isStoredVersion(entry)) {
          const snapshotKey = this.versionKey(entry.info.id);
          if (storage.getItem(snapshotKey) === null) {
            storage.setItem(snapshotKey, JSON.stringify(entry.page));
          }
          infos.push(entry.info);
        } else if (isVersionInfo(entry)) {
          infos.push(entry);
        }
      }
      storage.setItem(this.versionsKey, JSON.stringify(infos));
    } catch (err) {
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while migrating version history; the previous history was kept.',
        'Failed to migrate version history',
      );
    }
    return infos;
  }

  private readIndex(): PageVersionInfo[] {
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

    if (parsed.some(isStoredVersion)) {
      return this.migrateLegacyVersions(storage, parsed);
    }

    return parsed.filter(isVersionInfo);
  }

  private writeIndex(index: PageVersionInfo[]): void {
    const storage = this.requireStorage();
    try {
      storage.setItem(this.versionsKey, JSON.stringify(index));
    } catch (err) {
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while updating version history.',
        'Failed to write version history',
      );
    }
  }

  private appendVersion(page: SavedPage, status: PageVersionStatus): void {
    const storage = this.requireStorage();
    const versions = this.readIndex();
    const info: PageVersionInfo = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `version-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status,
      blockCount: countBlocks(page.blocks),
    };
    const next = [info, ...versions];
    const kept = next.slice(0, this.maxVersions);
    const pruned = next.slice(this.maxVersions);
    const snapshotKey = this.versionKey(info.id);

    this.writeSnapshot(snapshotKey, page);
    try {
      storage.setItem(this.versionsKey, JSON.stringify(kept));
    } catch (err) {
      try {
        storage.removeItem(snapshotKey);
      } catch {
        // Best-effort cleanup; the previous index remains intact.
      }
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while saving a new version; existing versions were kept.',
        'Failed to write version history',
      );
    }

    for (const version of pruned) {
      try {
        storage.removeItem(this.versionKey(version.id));
      } catch {
        // The index no longer references it; a stale snapshot is harmless.
      }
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
    const storage = this.requireStorage();
    let previousRaw: string | null;
    try {
      previousRaw = storage.getItem(this.key);
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to access storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }

    this.writePage(this.key, validated);
    try {
      this.appendVersion(validated, 'published');
    } catch (err) {
      try {
        if (previousRaw === null) {
          storage.removeItem(this.key);
        } else {
          storage.setItem(this.key, previousRaw);
        }
      } catch {
        // Best-effort rollback; surface the original failure.
      }
      throw err;
    }

    try {
      storage.removeItem(this.draftKey);
    } catch {
      // A stale draft is harmless; publishing already succeeded.
    }
  }

  async listVersions(): Promise<PageVersionInfo[]> {
    return [...this.readIndex()];
  }

  async loadVersion(id: string): Promise<SavedPage | null> {
    const versions = this.readIndex();
    if (!versions.some((version) => version.id === id)) return null;
    return this.readPage(this.versionKey(id));
  }

  async deleteVersion(id: string): Promise<void> {
    const storage = this.requireStorage();
    const versions = this.readIndex();
    if (!versions.some((version) => version.id === id)) return;
    const next = versions.filter((version) => version.id !== id);
    try {
      storage.setItem(this.versionsKey, JSON.stringify(next));
    } catch (err) {
      throw toStorageWriteError(
        err,
        'Storage quota exceeded while updating version history.',
        'Failed to write version history',
      );
    }
    try {
      storage.removeItem(this.versionKey(id));
    } catch (err) {
      throw new StorageUnavailableError(
        `Failed to delete version snapshot: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }

  async renameVersion(id: string, label: string): Promise<void> {
    const versions = this.readIndex();
    const index = versions.findIndex((version) => version.id === id);
    if (index === -1) return;
    const normalized = label.trim().slice(0, MAX_VERSION_LABEL_LENGTH);
    const current = versions[index]!;
    const nextInfo: PageVersionInfo = { ...current };
    if (normalized) {
      nextInfo.label = normalized;
    } else {
      delete nextInfo.label;
    }
    const next = versions.slice();
    next[index] = nextInfo;
    this.writeIndex(next);
  }
}

export function createLocalStorageAdapter(
  options?: LocalStorageAdapterOptions,
): LocalStorageAdapter {
  return new LocalStorageAdapter(options);
}

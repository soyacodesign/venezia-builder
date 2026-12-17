// adapters/localPageRepository.ts
import type { SavedPage, ValidatedPage } from '../core/types/page.js';
import type {
  PageDocument,
  PageSettings,
  PageStatus,
  PageSummary,
  PageWriteInput,
} from '../core/types/pageRepository.js';
import {
  MAX_PAGE_DESCRIPTION_LENGTH,
  MAX_PAGE_TITLE_LENGTH,
  PageRepositoryError,
  isValidPageId,
  normalizePageSlug,
  type VersionedPageRepository,
} from '../core/storage/pageRepository.js';
import {
  MAX_VERSION_LABEL_LENGTH,
  type PageVersionInfo,
  type PageVersionStatus,
} from '../core/storage/versionedAdapter.js';
import { hasControlChar } from '../core/security/cssValues.js';
import type { StorageLike } from './localStorageAdapter.js';

export interface LocalPageRepositoryOptions {
  storage?: StorageLike;
  prefix?: string;
  legacyKey?: string | null;
  legacyPageId?: string;
  legacySlug?: string;
  maxVersions?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function isStatus(value: unknown): value is PageStatus {
  return value === 'draft' || value === 'published';
}

function isVersionStatus(value: unknown): value is PageVersionStatus {
  return value === 'draft' || value === 'published';
}

function countUnknownBlocks(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  let total = 0;
  for (const entry of value) {
    total += 1;
    if (isRecord(entry) && Array.isArray(entry['children'])) {
      total += countUnknownBlocks(entry['children']);
    }
  }
  return total;
}

function toSettings(summary: PageSummary): PageSettings {
  const { blockCount: _blockCount, ...settings } = summary;
  return settings;
}

function parsePageSummary(value: unknown): PageSummary | null {
  if (!isRecord(value)) return null;
  const id = value['id'];
  const slug = value['slug'];
  const title = value['title'];
  const description = value['description'];
  const status = value['status'];
  const createdAt = value['createdAt'];
  const updatedAt = value['updatedAt'];
  const publishedAt = value['publishedAt'];
  const blockCount = value['blockCount'];
  if (!isValidPageId(id)) return null;
  if (typeof slug !== 'string' || normalizePageSlug(slug) !== slug) return null;
  if (typeof title !== 'string' || typeof description !== 'string') return null;
  if (!isStatus(status)) return null;
  if (typeof createdAt !== 'string' || typeof updatedAt !== 'string') return null;
  if (publishedAt !== undefined && typeof publishedAt !== 'string') return null;
  if (typeof blockCount !== 'number' || !Number.isFinite(blockCount) || blockCount < 0) {
    return null;
  }
  return {
    id,
    slug,
    title,
    description,
    status,
    createdAt,
    updatedAt,
    ...(publishedAt !== undefined ? { publishedAt } : {}),
    blockCount,
  };
}

function parseVersionInfo(value: unknown): PageVersionInfo | null {
  if (!isRecord(value)) return null;
  const id = value['id'];
  const createdAt = value['createdAt'];
  const status = value['status'];
  const label = value['label'];
  const blockCount = value['blockCount'];
  if (typeof id !== 'string' || typeof createdAt !== 'string' || !isVersionStatus(status)) {
    return null;
  }
  if (label !== undefined && typeof label !== 'string') return null;
  if (
    blockCount !== undefined &&
    (typeof blockCount !== 'number' || !Number.isFinite(blockCount) || blockCount < 0)
  ) {
    return null;
  }
  return {
    id,
    createdAt,
    status,
    ...(label !== undefined ? { label } : {}),
    ...(blockCount !== undefined ? { blockCount } : {}),
  };
}

function parseImportedVersionInfo(value: unknown): PageVersionInfo | null {
  const info = parseVersionInfo(value);
  if (!info) return null;
  if (info.id.length === 0 || info.id.length > 128 || hasControlChar(info.id)) return null;
  if (
    info.createdAt.length === 0 ||
    info.createdAt.length > 64 ||
    hasControlChar(info.createdAt) ||
    Number.isNaN(Date.parse(info.createdAt))
  ) {
    return null;
  }
  let label: string | undefined;
  if (info.label !== undefined) {
    if (hasControlChar(info.label)) return null;
    const trimmed = info.label.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_VERSION_LABEL_LENGTH) return null;
    label = trimmed;
  }
  return {
    id: info.id,
    createdAt: info.createdAt,
    status: info.status,
    ...(label !== undefined ? { label } : {}),
    ...(info.blockCount !== undefined ? { blockCount: info.blockCount } : {}),
  };
}

function safeDefaultText(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (trimmed.length === 0 || hasControlChar(trimmed)) return fallback;
  return trimmed.slice(0, maxLength);
}

function normalizeExplicitText(value: unknown, maxLength: number, field: string): string {
  if (typeof value !== 'string' || value.length > maxLength || hasControlChar(value)) {
    throw new PageRepositoryError(
      'invalid_settings',
      `${field} must be a string of at most ${maxLength} characters without control characters`,
    );
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new PageRepositoryError(
      'invalid_settings',
      `${field} must be at most ${maxLength} characters`,
    );
  }
  return trimmed;
}

export class LocalPageRepository implements VersionedPageRepository {
  private readonly storage: StorageLike | null;
  private readonly prefix: string;
  private readonly legacyKey: string | null;
  private readonly legacyPageId: string;
  private readonly legacySlug: string;
  private readonly maxVersions: number;

  constructor(options: LocalPageRepositoryOptions = {}) {
    const configuredPrefix = options.prefix ?? 'venezia_pages';
    this.prefix = configuredPrefix.trim() || 'venezia_pages';
    this.legacyKey = options.legacyKey === undefined ? 'venezia_saved_page' : options.legacyKey;
    const legacyPageId = options.legacyPageId ?? 'home';
    if (!isValidPageId(legacyPageId)) {
      throw new PageRepositoryError('invalid_page_id', 'legacyPageId is not a valid page id');
    }
    this.legacyPageId = legacyPageId;
    const legacySlug = normalizePageSlug(options.legacySlug ?? 'home');
    if (!legacySlug) {
      throw new PageRepositoryError('invalid_slug', 'legacySlug is not a valid page slug');
    }
    this.legacySlug = legacySlug;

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

  private get indexKey(): string {
    return `${this.prefix}:index`;
  }

  private pageKey(id: string): string {
    return `${this.prefix}:page:${id}`;
  }

  private draftKey(id: string): string {
    return `${this.prefix}:draft:${id}`;
  }

  private versionsKey(pageId: string): string {
    return `${this.prefix}:versions:${pageId}`;
  }

  private versionKey(pageId: string, versionId: string): string {
    return `${this.prefix}:version:${pageId}:${versionId}`;
  }

  private requireStorage(): StorageLike {
    if (!this.storage) {
      throw new PageRepositoryError(
        'storage_unavailable',
        'localStorage is not available in the current environment',
      );
    }
    return this.storage;
  }

  private getItem(key: string): string | null {
    const storage = this.requireStorage();
    try {
      return storage.getItem(key);
    } catch (err) {
      throw new PageRepositoryError(
        'storage_unavailable',
        `Failed to access storage: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }

  private setItem(key: string, value: string, quotaMessage: string, failurePrefix: string): void {
    const storage = this.requireStorage();
    try {
      storage.setItem(key, value);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        throw new PageRepositoryError('quota_exceeded', quotaMessage);
      }
      throw new PageRepositoryError(
        'storage_unavailable',
        `${failurePrefix}: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
    }
  }

  private removeItemBestEffort(key: string): void {
    if (!this.storage) return;
    try {
      this.storage.removeItem(key);
    } catch {
      // The index no longer references the key; an orphaned payload is harmless.
    }
  }

  private restoreItem(key: string, previousRaw: string | null): void {
    if (!this.storage) return;
    try {
      if (previousRaw === null) {
        this.storage.removeItem(key);
      } else {
        this.storage.setItem(key, previousRaw);
      }
    } catch {
      // Best-effort rollback; surface the original failure.
    }
  }

  private parseJson(raw: string, errorMessage: string): unknown {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      throw new PageRepositoryError('storage_read', errorMessage);
    }
  }

  private writeIndex(index: PageSummary[]): void {
    this.setItem(
      this.indexKey,
      JSON.stringify(index),
      'Storage quota exceeded while updating the page index.',
      'Failed to write the page index',
    );
  }

  private readIndex(): PageSummary[] {
    const raw = this.getItem(this.indexKey);
    if (raw === null) {
      return this.migrateLegacyPage();
    }
    if (raw.trim() === '') return [];
    const parsed = this.parseJson(raw, 'Stored page index is corrupted');
    if (!Array.isArray(parsed)) {
      throw new PageRepositoryError('storage_read', 'Stored page index is not an array');
    }
    const summaries: PageSummary[] = [];
    for (const entry of parsed) {
      const summary = parsePageSummary(entry);
      if (!summary) {
        throw new PageRepositoryError(
          'storage_read',
          'Stored page index contains an invalid entry',
        );
      }
      summaries.push(summary);
    }
    return summaries;
  }

  private migrateLegacyPage(): PageSummary[] {
    if (!this.legacyKey) return [];
    const raw = this.getItem(this.legacyKey);
    if (raw === null || raw.trim() === '') return [];
    const parsed = this.parseJson(raw, 'Stored legacy page is corrupted');
    if (!isRecord(parsed)) {
      throw new PageRepositoryError('storage_read', 'Stored legacy page is not a valid object');
    }
    const now = new Date().toISOString();
    const seo = isRecord(parsed['seo']) ? parsed['seo'] : {};
    const summary: PageSummary = {
      id: this.legacyPageId,
      slug: this.legacySlug,
      title: safeDefaultText(seo['title'], this.legacySlug, MAX_PAGE_TITLE_LENGTH),
      description: safeDefaultText(seo['description'], '', MAX_PAGE_DESCRIPTION_LENGTH),
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      blockCount: countUnknownBlocks(parsed['blocks']),
    };
    const pageKey = this.pageKey(this.legacyPageId);
    const previousRaw = this.getItem(pageKey);
    try {
      this.setItem(
        pageKey,
        JSON.stringify(parsed),
        'Storage quota exceeded while migrating the legacy page.',
        'Failed to migrate the legacy page',
      );
      this.writeIndex([summary]);
    } catch (err) {
      this.restoreItem(pageKey, previousRaw);
      throw err;
    }
    return [summary];
  }

  private readVersionIndex(pageId: string): PageVersionInfo[] {
    const raw = this.getItem(this.versionsKey(pageId));
    if (raw === null || raw.trim() === '') return [];
    const parsed = this.parseJson(raw, 'Stored version history is corrupted');
    if (!Array.isArray(parsed)) {
      throw new PageRepositoryError('storage_read', 'Stored version history is not an array');
    }
    const versions: PageVersionInfo[] = [];
    for (const entry of parsed) {
      const info = parseVersionInfo(entry);
      if (!info) {
        throw new PageRepositoryError(
          'storage_read',
          'Stored version history contains an invalid entry',
        );
      }
      versions.push(info);
    }
    return versions;
  }

  private writeVersionIndex(pageId: string, versions: PageVersionInfo[]): void {
    this.setItem(
      this.versionsKey(pageId),
      JSON.stringify(versions),
      'Storage quota exceeded while updating version history.',
      'Failed to write version history',
    );
  }

  private assertId(id: string): string {
    if (!isValidPageId(id)) {
      throw new PageRepositoryError('invalid_page_id', 'Page id is not valid');
    }
    return id;
  }

  private resolveSettings(
    id: string,
    input: PageWriteInput,
    slug: string,
    existing: PageSummary | undefined,
    publish: boolean,
  ): PageSummary {
    const now = new Date().toISOString();
    const title =
      input.title !== undefined
        ? normalizeExplicitText(input.title, MAX_PAGE_TITLE_LENGTH, 'title')
        : (existing?.title ?? safeDefaultText(input.page.seo.title, slug, MAX_PAGE_TITLE_LENGTH));
    const description =
      input.description !== undefined
        ? normalizeExplicitText(input.description, MAX_PAGE_DESCRIPTION_LENGTH, 'description')
        : (existing?.description ??
          safeDefaultText(input.page.seo.description, '', MAX_PAGE_DESCRIPTION_LENGTH));
    const status: PageStatus = publish ? 'published' : (existing?.status ?? 'draft');
    const publishedAt = publish ? now : existing?.publishedAt;
    return {
      id,
      slug,
      title,
      description,
      status,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      ...(publishedAt !== undefined ? { publishedAt } : {}),
      blockCount: flattenCount(input.page),
    };
  }

  private appendVersion(
    pageId: string,
    page: ValidatedPage,
    summary: PageSummary,
    previousPageRaw: string | null,
    previousIndexRaw: string | null,
  ): void {
    const versions = this.readVersionIndex(pageId);
    const info: PageVersionInfo = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `version-${Date.now()}`,
      createdAt: summary.updatedAt,
      status: 'published',
      blockCount: summary.blockCount,
    };
    const next = [info, ...versions];
    const kept = next.slice(0, this.maxVersions);
    const pruned = next.slice(this.maxVersions);
    const snapshotKey = this.versionKey(pageId, info.id);
    try {
      this.setItem(
        snapshotKey,
        JSON.stringify(page),
        'Storage quota exceeded while saving a new version; existing versions were kept.',
        'Failed to write version snapshot',
      );
      try {
        this.writeVersionIndex(pageId, kept);
      } catch (err) {
        this.removeItemBestEffort(snapshotKey);
        throw err;
      }
    } catch (err) {
      this.restoreItem(this.pageKey(pageId), previousPageRaw);
      this.restoreItem(this.indexKey, previousIndexRaw);
      throw err;
    }
    for (const version of pruned) {
      this.removeItemBestEffort(this.versionKey(pageId, version.id));
    }
  }

  private saveInternal(id: string, input: PageWriteInput, publish: boolean): PageSettings {
    const pageId = this.assertId(id);
    const slug = normalizePageSlug(input.slug);
    if (!slug) {
      throw new PageRepositoryError('invalid_slug', 'Page slug is not valid');
    }
    const index = this.readIndex();
    const existing = index.find((entry) => entry.id === pageId);
    if (index.some((entry) => entry.id !== pageId && entry.slug === slug)) {
      throw new PageRepositoryError('slug_taken', 'Page slug is already in use by another page');
    }
    const summary = this.resolveSettings(pageId, input, slug, existing, publish);
    const nextIndex = existing
      ? index.map((entry) => (entry.id === pageId ? summary : entry))
      : [...index, summary];
    const pageKey = this.pageKey(pageId);
    const previousPageRaw = this.getItem(pageKey);
    const previousIndexRaw = this.getItem(this.indexKey);

    try {
      this.setItem(
        pageKey,
        JSON.stringify(input.page),
        'Storage quota exceeded while writing the page.',
        'Failed to write the page',
      );
      this.writeIndex(nextIndex);
    } catch (err) {
      this.restoreItem(pageKey, previousPageRaw);
      this.restoreItem(this.indexKey, previousIndexRaw);
      throw err;
    }

    if (publish) {
      this.appendVersion(pageId, input.page, summary, previousPageRaw, previousIndexRaw);
      this.removeItemBestEffort(this.draftKey(pageId));
    }
    return toSettings(summary);
  }

  async listPages(): Promise<PageSummary[]> {
    return [...this.readIndex()];
  }

  async loadPage(id: string): Promise<PageDocument | null> {
    const pageId = this.assertId(id);
    const summary = this.readIndex().find((entry) => entry.id === pageId);
    if (!summary) return null;
    const raw = this.getItem(this.pageKey(pageId));
    if (raw === null || raw.trim() === '') {
      throw new PageRepositoryError('storage_read', 'Stored page content is missing');
    }
    const parsed = this.parseJson(raw, 'Stored page content is corrupted');
    if (!isRecord(parsed)) {
      throw new PageRepositoryError('storage_read', 'Stored page content is not a valid object');
    }
    return { settings: toSettings(summary), page: parsed as unknown as SavedPage };
  }

  async savePage(id: string, input: PageWriteInput): Promise<PageSettings> {
    return this.saveInternal(id, input, false);
  }

  async publishPage(id: string, input: PageWriteInput): Promise<PageSettings> {
    return this.saveInternal(id, input, true);
  }

  async saveDraft(pageId: string, input: PageWriteInput): Promise<void> {
    const id = this.assertId(pageId);
    if (!normalizePageSlug(input.slug)) {
      throw new PageRepositoryError('invalid_slug', 'Page slug is not valid');
    }
    const index = this.readIndex();
    if (!index.some((entry) => entry.id === id)) {
      throw new PageRepositoryError('page_not_found', 'Page does not exist');
    }
    this.setItem(
      this.draftKey(id),
      JSON.stringify(input.page),
      'Storage quota exceeded while writing the page draft.',
      'Failed to write the page draft',
    );
  }

  async loadDraft(pageId: string): Promise<SavedPage | null> {
    const id = this.assertId(pageId);
    const pages = this.readIndex();
    if (!pages.some((entry) => entry.id === id)) return null;
    const raw = this.getItem(this.draftKey(id));
    if (raw === null || raw.trim() === '') return null;
    const parsed = this.parseJson(raw, 'Stored page draft is corrupted');
    if (!isRecord(parsed)) {
      throw new PageRepositoryError('storage_read', 'Stored page draft is not a valid object');
    }
    return parsed as unknown as SavedPage;
  }

  async discardDraft(pageId: string): Promise<void> {
    const id = this.assertId(pageId);
    this.removeItemBestEffort(this.draftKey(id));
  }

  async deletePage(id: string): Promise<void> {
    const pageId = this.assertId(id);
    const index = this.readIndex();
    if (!index.some((entry) => entry.id === pageId)) return;
    const versions = this.readVersionIndex(pageId);
    const nextIndex = index.filter((entry) => entry.id !== pageId);
    this.writeIndex(nextIndex);
    this.removeItemBestEffort(this.pageKey(pageId));
    this.removeItemBestEffort(this.draftKey(pageId));
    for (const version of versions) {
      this.removeItemBestEffort(this.versionKey(pageId, version.id));
    }
    this.removeItemBestEffort(this.versionsKey(pageId));
  }

  async listVersions(pageId: string): Promise<PageVersionInfo[]> {
    const id = this.assertId(pageId);
    const pages = this.readIndex();
    if (!pages.some((entry) => entry.id === id)) return [];
    return [...this.readVersionIndex(id)];
  }

  async loadVersion(pageId: string, versionId: string): Promise<SavedPage | null> {
    const id = this.assertId(pageId);
    const versions = await this.listVersions(id);
    if (!versions.some((version) => version.id === versionId)) return null;
    const raw = this.getItem(this.versionKey(id, versionId));
    if (raw === null || raw.trim() === '') return null;
    const parsed = this.parseJson(raw, 'Stored version snapshot is corrupted');
    if (!isRecord(parsed)) {
      throw new PageRepositoryError(
        'storage_read',
        'Stored version snapshot is not a valid object',
      );
    }
    return parsed as unknown as SavedPage;
  }

  async deleteVersion(pageId: string, versionId: string): Promise<void> {
    const id = this.assertId(pageId);
    const versions = this.readVersionIndex(id);
    if (!versions.some((version) => version.id === versionId)) return;
    const next = versions.filter((version) => version.id !== versionId);
    this.writeVersionIndex(id, next);
    this.removeItemBestEffort(this.versionKey(id, versionId));
  }

  async renameVersion(pageId: string, versionId: string, label: string): Promise<void> {
    const id = this.assertId(pageId);
    const versions = this.readVersionIndex(id);
    const index = versions.findIndex((version) => version.id === versionId);
    if (index === -1) return;
    const normalized = label.trim().slice(0, MAX_VERSION_LABEL_LENGTH);
    const current = versions[index];
    if (!current) return;
    const nextInfo: PageVersionInfo = { ...current };
    if (normalized) {
      nextInfo.label = normalized;
    } else {
      delete nextInfo.label;
    }
    const next = versions.slice();
    next[index] = nextInfo;
    this.writeVersionIndex(id, next);
  }

  async importVersion(pageId: string, info: PageVersionInfo, page: ValidatedPage): Promise<void> {
    const id = this.assertId(pageId);
    const index = this.readIndex();
    if (!index.some((entry) => entry.id === id)) {
      throw new PageRepositoryError('page_not_found', 'Page does not exist');
    }
    const version = parseImportedVersionInfo(info);
    if (!version) {
      throw new PageRepositoryError('invalid_settings', 'Version metadata is not valid');
    }
    const versions = this.readVersionIndex(id);
    const next = [version, ...versions.filter((entry) => entry.id !== version.id)];
    const kept = next.slice(0, this.maxVersions);
    const pruned = next.slice(this.maxVersions);
    const snapshotKey = this.versionKey(id, version.id);
    const previousSnapshotRaw = this.getItem(snapshotKey);
    const previousIndexRaw = this.getItem(this.versionsKey(id));
    try {
      this.setItem(
        snapshotKey,
        JSON.stringify(page),
        'Storage quota exceeded while importing a page version; existing versions were kept.',
        'Failed to write version snapshot',
      );
      try {
        this.writeVersionIndex(id, kept);
      } catch (err) {
        this.restoreItem(snapshotKey, previousSnapshotRaw);
        throw err;
      }
    } catch (err) {
      this.restoreItem(snapshotKey, previousSnapshotRaw);
      this.restoreItem(this.versionsKey(id), previousIndexRaw);
      throw err;
    }
    for (const entry of pruned) {
      this.removeItemBestEffort(this.versionKey(id, entry.id));
    }
  }
}

function flattenCount(page: ValidatedPage): number {
  return countUnknownBlocks(page.blocks);
}

export function createLocalPageRepository(
  options?: LocalPageRepositoryOptions,
): LocalPageRepository {
  return new LocalPageRepository(options);
}

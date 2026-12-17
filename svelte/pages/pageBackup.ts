// svelte/pages/pageBackup.ts
import type { SavedPage, ValidatedPage } from '../../core/types/page';
import type { PageStatus } from '../../core/types/pageRepository';
import {
  MAX_VERSION_LABEL_LENGTH,
  type PageVersionInfo,
} from '../../core/storage/versionedAdapter';
import {
  MAX_PAGE_DESCRIPTION_LENGTH,
  MAX_PAGE_SLUG_LENGTH,
  MAX_PAGE_TITLE_LENGTH,
  normalizePageSlug,
} from '../../core/storage/pageRepository';
import { hasControlChar } from '../../core/security/cssValues';
import { validatePage } from '../../core/validators/validatePage';

export const PAGES_BACKUP_FORMAT = 'venezia-pages-backup';
export const PAGES_BACKUP_VERSION = 2;
export const MAX_PAGES_BACKUP_BYTES = 8 * 1024 * 1024;
export const MAX_PAGES_BACKUP_COUNT = 200;
export const MAX_PAGES_BACKUP_VERSIONS_PER_PAGE = 200;

export class PagesBackupTooLargeError extends Error {
  constructor() {
    super(`Pages backup exceeds the maximum allowed size of ${MAX_PAGES_BACKUP_BYTES} bytes`);
    this.name = 'PagesBackupTooLargeError';
  }
}

export class PagesBackupInvalidError extends Error {
  constructor(message = 'Pages backup is not valid') {
    super(message);
    this.name = 'PagesBackupInvalidError';
  }
}

export interface PagesBackupInputVersion {
  info: PageVersionInfo;
  page: SavedPage;
}

export interface PagesBackupVersion {
  info: PageVersionInfo;
  page: ValidatedPage;
}

export interface PagesBackupInputEntry {
  slug: string;
  title: string;
  description: string;
  status: PageStatus;
  page: SavedPage;
  draft?: SavedPage;
  versions?: PagesBackupInputVersion[];
}

export interface PagesBackupEntry {
  slug: string;
  title: string;
  description: string;
  status: PageStatus;
  page: ValidatedPage;
  draft?: ValidatedPage;
  versions?: PagesBackupVersion[];
}

interface PagesBackupFile {
  format: typeof PAGES_BACKUP_FORMAT;
  version: typeof PAGES_BACKUP_VERSION;
  exportedAt: string;
  pages: PagesBackupEntry[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateSlug(value: unknown): string {
  if (typeof value !== 'string' || value.length > MAX_PAGE_SLUG_LENGTH) {
    throw new PagesBackupInvalidError('Backup contains an invalid page slug');
  }
  const normalized = normalizePageSlug(value);
  if (!normalized || normalized !== value) {
    throw new PagesBackupInvalidError('Backup contains an invalid page slug');
  }
  return normalized;
}

function validateText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string' || hasControlChar(value)) {
    throw new PagesBackupInvalidError('Backup contains invalid page metadata');
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new PagesBackupInvalidError('Backup contains invalid page metadata');
  }
  return trimmed;
}

function validateStatus(value: unknown): PageStatus {
  if (value !== 'draft' && value !== 'published') {
    throw new PagesBackupInvalidError('Backup contains an invalid page status');
  }
  return value;
}

function validateVersionInfo(value: unknown): PageVersionInfo {
  if (!isRecord(value)) {
    throw new PagesBackupInvalidError('Backup contains an invalid version entry');
  }
  const id = value['id'];
  const createdAt = value['createdAt'];
  const status = value['status'];
  const label = value['label'];
  const blockCount = value['blockCount'];
  if (typeof id !== 'string' || id.length === 0 || id.length > 128 || hasControlChar(id)) {
    throw new PagesBackupInvalidError('Backup contains an invalid version entry');
  }
  if (
    typeof createdAt !== 'string' ||
    createdAt.length === 0 ||
    createdAt.length > 64 ||
    hasControlChar(createdAt) ||
    Number.isNaN(Date.parse(createdAt))
  ) {
    throw new PagesBackupInvalidError('Backup contains an invalid version entry');
  }
  if (status !== 'draft' && status !== 'published') {
    throw new PagesBackupInvalidError('Backup contains an invalid version entry');
  }
  let normalizedLabel: string | undefined;
  if (label !== undefined) {
    if (typeof label !== 'string' || hasControlChar(label)) {
      throw new PagesBackupInvalidError('Backup contains an invalid version entry');
    }
    const trimmed = label.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_VERSION_LABEL_LENGTH) {
      throw new PagesBackupInvalidError('Backup contains an invalid version entry');
    }
    normalizedLabel = trimmed;
  }
  if (
    blockCount !== undefined &&
    (typeof blockCount !== 'number' || !Number.isFinite(blockCount) || blockCount < 0)
  ) {
    throw new PagesBackupInvalidError('Backup contains an invalid version entry');
  }
  return {
    id,
    createdAt,
    status,
    ...(normalizedLabel !== undefined ? { label: normalizedLabel } : {}),
    ...(blockCount !== undefined ? { blockCount } : {}),
  };
}

function validateVersions(value: unknown): PagesBackupVersion[] {
  if (!Array.isArray(value) || value.length > MAX_PAGES_BACKUP_VERSIONS_PER_PAGE) {
    throw new PagesBackupInvalidError('Backup contains invalid version history');
  }
  const seen = new Set<string>();
  return value.map((raw) => {
    if (!isRecord(raw)) {
      throw new PagesBackupInvalidError('Backup contains an invalid version entry');
    }
    const info = validateVersionInfo(raw['info']);
    if (seen.has(info.id)) {
      throw new PagesBackupInvalidError('Backup contains duplicate version ids');
    }
    seen.add(info.id);
    const page = validatePage(raw['page']);
    return { info, page };
  });
}

function validateExportedAt(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > 64 ||
    hasControlChar(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    throw new PagesBackupInvalidError('Backup contains an invalid export timestamp');
  }
  return value;
}

function validateEntry(value: unknown): PagesBackupEntry {
  if (!isRecord(value)) {
    throw new PagesBackupInvalidError('Backup contains an invalid page entry');
  }
  const slug = validateSlug(value['slug']);
  const title = validateText(value['title'], MAX_PAGE_TITLE_LENGTH);
  const description = validateText(value['description'], MAX_PAGE_DESCRIPTION_LENGTH);
  const status = validateStatus(value['status']);
  const page = validatePage(value['page']);
  const draftValue = value['draft'];
  const draft = draftValue === undefined ? undefined : validatePage(draftValue);
  const rawVersions = value['versions'];
  const versions = rawVersions === undefined ? undefined : validateVersions(rawVersions);
  return {
    slug,
    title,
    description,
    status,
    page,
    ...(draft ? { draft } : {}),
    ...(versions && versions.length > 0 ? { versions } : {}),
  };
}

export function exportPagesBackupJson(
  entries: PagesBackupInputEntry[],
  exportedAt: string = new Date().toISOString(),
): string {
  if (entries.length === 0) {
    throw new PagesBackupInvalidError('Backup has no pages');
  }
  if (entries.length > MAX_PAGES_BACKUP_COUNT) {
    throw new PagesBackupInvalidError('Backup has too many pages');
  }
  const timestamp = validateExportedAt(exportedAt);
  const seen = new Set<string>();
  const pages: PagesBackupEntry[] = entries.map((entry) => {
    const slug = validateSlug(entry.slug);
    if (seen.has(slug)) {
      throw new PagesBackupInvalidError('Backup contains duplicate page slugs');
    }
    seen.add(slug);
    const title = validateText(entry.title, MAX_PAGE_TITLE_LENGTH);
    const description = validateText(entry.description, MAX_PAGE_DESCRIPTION_LENGTH);
    const status = validateStatus(entry.status);
    const page = validatePage(entry.page);
    const draft = entry.draft === undefined ? undefined : validatePage(entry.draft);
    const versions = entry.versions === undefined ? undefined : validateVersions(entry.versions);
    return {
      slug,
      title,
      description,
      status,
      page,
      ...(draft ? { draft } : {}),
      ...(versions && versions.length > 0 ? { versions } : {}),
    };
  });
  const file: PagesBackupFile = {
    format: PAGES_BACKUP_FORMAT,
    version: PAGES_BACKUP_VERSION,
    exportedAt: timestamp,
    pages,
  };
  const json = `${JSON.stringify(file, null, 2)}\n`;
  if (new TextEncoder().encode(json).byteLength > MAX_PAGES_BACKUP_BYTES) {
    throw new PagesBackupTooLargeError();
  }
  return json;
}

export function importPagesBackupJson(text: string): PagesBackupEntry[] {
  if (typeof text !== 'string') {
    throw new PagesBackupInvalidError('Pages backup must be text');
  }
  if (new TextEncoder().encode(text).byteLength > MAX_PAGES_BACKUP_BYTES) {
    throw new PagesBackupTooLargeError();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new PagesBackupInvalidError('Pages backup is not valid JSON');
  }
  if (!isRecord(parsed)) {
    throw new PagesBackupInvalidError('Pages backup must be an object');
  }
  if (parsed['format'] !== PAGES_BACKUP_FORMAT) {
    throw new PagesBackupInvalidError('Unsupported pages backup format');
  }
  const version = parsed['version'];
  if (version !== 1 && version !== PAGES_BACKUP_VERSION) {
    throw new PagesBackupInvalidError('Unsupported pages backup version');
  }
  validateExportedAt(parsed['exportedAt']);
  const rawPages = parsed['pages'];
  if (!Array.isArray(rawPages) || rawPages.length === 0) {
    throw new PagesBackupInvalidError('Pages backup has no pages');
  }
  if (rawPages.length > MAX_PAGES_BACKUP_COUNT) {
    throw new PagesBackupInvalidError('Pages backup has too many pages');
  }
  const seen = new Set<string>();
  const entries: PagesBackupEntry[] = [];
  for (const raw of rawPages) {
    const entry = validateEntry(raw);
    if (seen.has(entry.slug)) {
      throw new PagesBackupInvalidError('Pages backup contains duplicate page slugs');
    }
    seen.add(entry.slug);
    entries.push(entry);
  }
  return entries;
}

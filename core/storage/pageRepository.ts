// core/storage/pageRepository.ts
import type { SavedPage, ValidatedPage } from '../types/page.js';
import type {
  PageDocument,
  PageSettings,
  PageSummary,
  PageWriteInput,
} from '../types/pageRepository.js';
import type { PageVersionInfo } from './versionedAdapter.js';

export const PAGE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
export const PAGE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_PAGE_SLUG_LENGTH = 80;
export const MAX_PAGE_TITLE_LENGTH = 160;
export const MAX_PAGE_DESCRIPTION_LENGTH = 320;

export type PageRepositoryErrorCode =
  | 'invalid_page_id'
  | 'invalid_slug'
  | 'slug_taken'
  | 'invalid_settings'
  | 'page_not_found'
  | 'storage_unavailable'
  | 'storage_read'
  | 'quota_exceeded';

export class PageRepositoryError extends Error {
  readonly code: PageRepositoryErrorCode;

  constructor(code: PageRepositoryErrorCode, message: string) {
    super(message);
    this.name = 'PageRepositoryError';
    this.code = code;
  }
}

export function isValidPageId(value: unknown): value is string {
  return typeof value === 'string' && PAGE_ID_REGEX.test(value);
}

export function normalizePageSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const slug = value.trim().toLowerCase();
  if (slug.length === 0 || slug.length > MAX_PAGE_SLUG_LENGTH) return null;
  return PAGE_SLUG_REGEX.test(slug) ? slug : null;
}

export interface PageRepository {
  listPages(): Promise<PageSummary[]>;
  loadPage(id: string): Promise<PageDocument | null>;
  savePage(id: string, input: PageWriteInput): Promise<PageSettings>;
  deletePage(id: string): Promise<void>;
  listVersions(pageId: string): Promise<PageVersionInfo[]>;
  loadVersion(pageId: string, versionId: string): Promise<SavedPage | null>;
}

export interface VersionedPageRepository extends PageRepository {
  publishPage?(id: string, input: PageWriteInput): Promise<PageSettings>;
  loadDraft?(pageId: string): Promise<SavedPage | null>;
  saveDraft?(pageId: string, input: PageWriteInput): Promise<void>;
  discardDraft?(pageId: string): Promise<void>;
  deleteVersion?(pageId: string, versionId: string): Promise<void>;
  renameVersion?(pageId: string, versionId: string, label: string): Promise<void>;
  /**
   * Stores the supplied version snapshot with the given metadata (id, timestamp,
   * status, label, blockCount) instead of generating a new one. Repositories keep
   * newest-first order, so callers restoring a full list import oldest first, and
   * apply their retention limit while importing.
   */
  importVersion?(pageId: string, info: PageVersionInfo, page: ValidatedPage): Promise<void>;
}

export function isVersionedPageRepository(
  repository: PageRepository,
): repository is VersionedPageRepository {
  return (
    'publishPage' in repository ||
    'loadDraft' in repository ||
    'saveDraft' in repository ||
    'discardDraft' in repository ||
    'deleteVersion' in repository ||
    'renameVersion' in repository ||
    'importVersion' in repository
  );
}

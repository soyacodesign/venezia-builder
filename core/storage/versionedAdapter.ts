// core/storage/versionedAdapter.ts
import type { SavedPage, ValidatedPage } from '../types/page.js';
import type { StorageAdapter } from './adapter.js';

export type PageVersionStatus = 'draft' | 'published';

export const MAX_VERSION_LABEL_LENGTH = 80;

export interface PageVersionInfo {
  id: string;
  createdAt: string;
  status: PageVersionStatus;
  label?: string;
  blockCount?: number;
}

/**
 * Optional extension for adapters that support drafts, publishing and a
 * persistent version history. The base `StorageAdapter` contract is unchanged.
 */
export interface VersionedStorageAdapter extends StorageAdapter {
  loadDraft?(): Promise<SavedPage | null>;
  saveDraft?(validated: ValidatedPage): Promise<void>;
  publish?(validated: ValidatedPage): Promise<void>;
  listVersions?(): Promise<PageVersionInfo[]>;
  loadVersion?(id: string): Promise<SavedPage | null>;
  deleteVersion?(id: string): Promise<void>;
  renameVersion?(id: string, label: string): Promise<void>;
}

export function isVersionedStorageAdapter(
  adapter: StorageAdapter,
): adapter is VersionedStorageAdapter {
  return (
    'saveDraft' in adapter ||
    'publish' in adapter ||
    'listVersions' in adapter ||
    'loadVersion' in adapter ||
    'loadDraft' in adapter
  );
}

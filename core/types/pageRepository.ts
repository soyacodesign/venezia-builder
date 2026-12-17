// core/types/pageRepository.ts
import type { SavedPage, ValidatedPage } from './page.js';

export type PageStatus = 'draft' | 'published';

export interface PageSettings {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: PageStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface PageSummary extends PageSettings {
  blockCount: number;
}

export interface PageDocument {
  settings: PageSettings;
  page: SavedPage;
}

export interface PageWriteInput {
  slug: string;
  title?: string;
  description?: string;
  page: ValidatedPage;
}

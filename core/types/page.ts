// core/types/page.ts
import type { GlobalSettings } from './global';
import type { Block } from './block';
import type { SeoResult } from './seo';

export const CURRENT_SCHEMA_VERSION = 1;

export interface SavedPage {
  schemaVersion: number;
  globalSettings: GlobalSettings;
  blocks: Block[];
  seo: SeoResult;
}

declare const validatedBrand: unique symbol;
export type ValidatedPage = SavedPage & { readonly [validatedBrand]: true };

// core/types/page.ts
import type { GlobalSettings } from './global.js';
import type { Block } from './block.js';
import type { SeoResult } from './seo.js';

export const CURRENT_SCHEMA_VERSION = 1;

export interface SavedPage {
  schemaVersion: number;
  globalSettings: GlobalSettings;
  blocks: Block[];
  seo: SeoResult;
}

declare const validatedBrand: unique symbol;
export type ValidatedPage = SavedPage & { readonly [validatedBrand]: true };

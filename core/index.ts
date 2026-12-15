// core/index.ts
// Runtime entry for Node and non-Svelte consumers. No Svelte imports.
export {
  validatePage,
  PageValidationError,
  type ValidationIssue,
  type ValidationCode,
} from './validators/validatePage.js';
export { createDefaultPage } from './page/defaultPage.js';
export { createDefaultSettings } from './page/defaultSettings.js';
export { blockRegistry, getBlockSchema } from './blocks/registry.js';
export { extractSeo } from './seo/extractSeo.js';
export {
  diffPageVersions,
  valuesEqual,
  type PageDiff,
  type PageBlockDiff,
  type PageBlockChangeKind,
  type PageDiffArea,
} from './history/pageDiff.js';
export { compileBlockCss, compileGlobalCss, compileVisibilityCss } from './compiler/css.js';
export {
  isVersionedStorageAdapter,
  type PageVersionInfo,
  type PageVersionStatus,
  type VersionedStorageAdapter,
} from './storage/versionedAdapter.js';
export { BLOCK_TYPES } from './types/schema.js';
export * from './types/index.js';

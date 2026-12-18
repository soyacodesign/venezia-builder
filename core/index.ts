// core/index.ts
// Runtime entry for Node and non-Svelte consumers. No Svelte imports.
export {
  validatePage,
  PageValidationError,
  type ValidatePageOptions,
  type ValidationIssue,
  type ValidationCode,
} from './validators/validatePage.js';
export { createDefaultPage } from './page/defaultPage.js';
export { createDefaultSettings } from './page/defaultSettings.js';
export {
  blockRegistry,
  getBlockSchema,
  createBlockSchemaLookup,
  registerBlockSchemas,
  BlockRegistryError,
  type BlockRegistryErrorCode,
  type BlockSchemaLookup,
} from './blocks/registry.js';
export { extractSeo } from './seo/extractSeo.js';
export {
  diffPageVersions,
  valuesEqual,
  type PageDiff,
  type PageBlockDiff,
  type PageBlockChangeKind,
  type PageDiffArea,
} from './history/pageDiff.js';
export {
  compileBlockCss,
  compileGlobalCss,
  compileVisibilityCss,
  collectUsedGlobalTokenIds,
  type GlobalCssOptions,
} from './compiler/css.js';
export { compileContainerLayoutCss } from './compiler/containerLayout.js';
export { MAX_BLOCK_DEPTH, MAX_TOTAL_BLOCKS, MAX_CHILDREN_PER_CONTAINER } from './limits.js';
export {
  isVersionedStorageAdapter,
  MAX_VERSION_LABEL_LENGTH,
  type PageVersionInfo,
  type PageVersionStatus,
  type VersionedStorageAdapter,
} from './storage/versionedAdapter.js';
export {
  PAGE_ID_REGEX,
  PAGE_SLUG_REGEX,
  MAX_PAGE_SLUG_LENGTH,
  MAX_PAGE_TITLE_LENGTH,
  MAX_PAGE_DESCRIPTION_LENGTH,
  PageRepositoryError,
  isValidPageId,
  normalizePageSlug,
  isVersionedPageRepository,
  type PageRepositoryErrorCode,
  type PageRepository,
  type VersionedPageRepository,
} from './storage/pageRepository.js';
export { BLOCK_TYPES } from './types/schema.js';
export {
  SITE_THEME_VERSION,
  SITE_THEME_ID_PATTERN,
  MAX_SITE_THEME_COLORS,
  MAX_SITE_THEME_FONTS,
  MAX_SITE_THEME_CSS_LENGTH,
  SEMANTIC_COLOR_TOKENS,
  SiteThemeError,
  parseSiteTheme,
  applySiteTheme,
  compileSiteThemeCss,
  type SemanticColorToken,
  type SiteThemeFont,
  type SiteThemeDark,
  type SiteTheme,
  type SiteThemeCssOptions,
  type SiteThemeErrorCode,
} from './theme/siteTheme.js';
export {
  ISLAND_ID_PATTERN,
  ISLAND_MARKER_ATTRIBUTE,
  DEFAULT_ISLAND_MAX_GZIP_BYTES,
  DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES,
  MAX_ISLANDS_PER_ALLOWLIST,
  IslandDeclarationError,
  isValidIslandId,
  validateIslandDeclaration,
  parseIslandAllowlist,
  effectiveIslandGzipBudget,
  effectiveTotalIslandGzipBudget,
  type IslandKind,
  type IslandSource,
  type IslandConsent,
  type IslandDeclaration,
  type IslandAllowlist,
  type IslandValidationCode,
} from './islands/islands.js';
export * from './types/index.js';

# API Reference

## Entries

- `venezia-builder/core` — **Node/Svelte-free** ESM runtime (explicit `.js` imports):
  `validatePage`, defaults, CSS compiler, `SiteTheme`, island contract, SEO/diff
  helpers, repository/storage contracts and types. Works with plain `node` without
  a bundler.
- `venezia-builder/editor` — `EditorApp`, `PagePreview`, `EditorStore`, media adapters
  and i18n. Contains Svelte 5 components; requires a Svelte-aware bundler
  (SvelteKit/Vite).
- `venezia-builder/renderer` — SSR renderers, `renderPublishedPage`, CSS helpers,
  templates, pack registry and i18n. Contains Svelte 5 components; requires a
  Svelte-aware bundler (SvelteKit/Vite).
- `venezia-builder` — combined export kept for backwards compatibility (also contains
  Svelte components; requires SvelteKit/Vite).
- `venezia-builder/adapters/*` — localStorage, Supabase and local page repository
  adapters (no `.svelte`; usable from Node ESM or a bundler).

SvelteKit/Vite compiles the `.svelte` files when building SSR and client bundles, so
importing `./renderer` or `./editor` from routes/components is supported. Importing
them **directly from raw Node ESM is not supported** because Node cannot execute
`.svelte` files; use `venezia-builder/core` for Svelte-free server/Node logic. In the
browser, the editor entry is an application bundle and ships JavaScript; only the
published output is governed by the 0 KB JS/islands policy.

## Public API (`venezia-builder`)

### i18n (`getLocale`, `setLocale`, `t`, `registerMessages`, `setTranslator`, `refreshTranslations`, `registerSchemaLabels`)

- `setLocale('en' | 'es')` / `getLocale()` — reactive built-in locale.
- `t(key, params?)` — looks up the external translator first (when set), then
  messages registered with `registerMessages`, then built-in `messages` for the
  active locale with English fallback, and finally the key itself. `{param}`
  placeholders are interpolated after resolution. `TranslationKey` accepts
  built-in `MessageKey` or custom pack keys.
- `registerMessages({ en?: Record<string, string>, es?: Record<string, string> })`
  — adds custom keys and/or overrides built-in strings for a locale. Returns a
  disposer restoring the previous entries. Built-in `messages.ts` stays
  untouched and keeps its 1:1 `en`/`es` parity.
- `setTranslator(fn | null)` — external translator adapter `(key, params) =>
  string | undefined`. Returning `undefined` or throwing falls back to
  registered/built-in messages. Pass `null` to remove it.
- `refreshTranslations()` — bumps the reactive translation revision (call it
  when the host app's own locale changes with a non-reactive translator).
- `registerSchemaLabels({ blocks?, categories?, properties? })` — registers
  translations keyed by the English source label for block labels, categories
  and property labels (for packs/custom schema text). Precedence: external
  (last registered) → built-in label maps → source string. Returns a disposer.
- Exported from the package root, `venezia-builder/editor` and
  `venezia-builder/renderer` (set locale/translations before SSR publish to
  localize renderer labels).

### `validatePage(input: unknown, options?: ValidatePageOptions): ValidatedPage`

Validates unknown input against the strict schema. Returns a branded `ValidatedPage` or throws `PageValidationError` with machine-readable issues. Block content and repeater items reject unknown fields (`unknown_property`).

Optional `options.blocks` accepts extra `BlockSchema[]` for that call only
(built-ins plus extras, without globally registered pack schemas). Without it,
built-ins plus schemas registered with `registerBlockPack()`/`registerBlockSchemas()`
are accepted. Missing types still fail with `unknown_block_type`.

### Extensible block registry

- `registerBlockSchemas(schemas: readonly BlockSchema[]): () => void` (core) —
  registers additional schemas globally, atomically; rejects collisions with
  built-ins/registered types via `BlockRegistryError` (`invalid_block_schema`,
  `block_type_exists`). Returns a disposer.
- `createBlockSchemaLookup(extraSchemas?: readonly BlockSchema[])` — isolated
  lookup helper (built-ins + extras).
- `registerBlockPack(extensions: readonly BlockExtension[]): () => void`
  (Svelte entries) — registers `{ schema, renderer, css?, editor? }` atomically,
  including the palette catalog, extension CSS and optional custom editor.
  Throws `BlockRegistryError` (`invalid_block_extension` for malformed
  renderer/editor) on failure and returns a disposer.
- `getBlockEditor(type)` — returns a registered custom editor component, if any.
- Extension `css` is included by `getBlockCss`/`getPageBlockCss`; pack code and
  CSS are trusted application code (not validated like `Block.customCss`). See
  `docs/custom-blocks.md`.

### Safe custom CSS (`Block.customCss?: string`)

Each block accepts optional CSS **declarations only** (no selectors, braces, at-rules,
`url()`, functions, quotes, escapes or `!important`). Allowed properties are a visual
subset: colors (`hex`/`rgb`/`hsl`/`var(--sb-c-*)`), `font-size`, `font-weight`,
`font-style`, `line-height`, `letter-spacing`, `word-spacing`, `text-align`,
`text-transform`, `text-decoration-*`, `opacity`, `border-radius`, `border-*`,
`outline-*`, padding/margin sides, `gap`/`row-gap`/`column-gap`, `width`/`height`,
`min-*`/`max-*`. Limits: 2,000 characters and 24 declarations per block (120 per
value). `validatePage()` canonicalizes valid declarations, rejects invalid ones with
`invalid_custom_css` and unknown color tokens with `unknown_global_token`.
`compileBlockCss()` re-validates defensively and appends the declarations inside
`.sb-<id> { … }` after the block styles/responsive/hover rules (invalid input is
omitted, so the live preview never emits unsafe CSS). Published CSS still has 0 KB JS;
these declarations count toward the page CSS budget and color tokens they reference
are preserved by token pruning.

### Global button styles (`GlobalSettings.buttons?`)

Optional `GlobalButtonStyles`: `color` / `backgroundColor` (`TokenOrValue<CssColor>`)
and non-negative `borderRadius`, `paddingY`, `paddingX` (`CssLength`). Validated
strictly (unknown keys rejected, lengths fail with `invalid_length`, colors/tokens
validated and checked with `unknown_global_token`). `compileGlobalCss()` emits only
the provided `:root` variables `--sb-button-color`, `--sb-button-bg`,
`--sb-button-radius`, `--sb-button-padding-y` and `--sb-button-padding-x`, keeping
referenced global color tokens during published token pruning. Components consume
them through `var(--sb-button-*, fallback)` so defaults stay unchanged when the
setting is absent: Button primary/secondary (secondary stays outlined using
`--sb-button-bg`), Hero CTA, Plans CTA, Navbar CTA, Lead Form submit, Map link and CTA
link shape. Text links (Columns, Icon Box, Image Box) and Social Icons labels keep
their local surfaces; filled buttons get CSS-only hover brightness and visible
`:focus-visible` outlines (0 KB JS).

### Site theme/pack (`SiteTheme`)

A versioned, external theme supplied at the render/editor boundary (outside
`SavedPage`). Precedence: core defaults → `SavedPage.globalSettings` →
**`SiteTheme`** → block styles/custom CSS. See `docs/theme-pack.md`.

- `parseSiteTheme(input)` — validates `{ version: 1, id, name?, colors?, fonts?,
  semantic?, borderRadius?, background?, buttons?, dark?, css? }` fail-closed
  (`SiteThemeError`, code `invalid_theme`). Color maps use literal CSS colors;
  semantic tokens use `TokenOrValue<CssColor>`.
- `applySiteTheme(settings, theme?)` — returns a new `GlobalSettings` with the
  theme layered over page settings (does not mutate inputs).
- `compileSiteThemeCss(settings, theme, options?)` - emits semantic tokens
  (`--sb-color-bg/surface/text/muted/border/accent/on-accent`), dark mode
  (`@media (prefers-color-scheme: dark)` by default, or
  `:root[data-theme="dark"]` with `dark.mode: "attribute"`), and `theme.css`.
  Unknown color token references throw `SiteThemeError`. Optional
  `options.scopeSelector` (simple class selector, e.g. `.canvas-container`)
  rewrites `:root`/dark selectors to that scope and wraps `theme.css` in
  `@scope (<scope>)`; the editor uses this for its live canvas so editor chrome
  is never styled by page/theme CSS. Published output omits it.
- Render/publish helpers accept an optional `siteTheme` argument:
  `renderPublishedPage(page, settings, blockCss?, siteTheme?)` and
  `compilePublishedCss(page, settings, blockCss?, siteTheme?)`; preview and
  editor accept `siteTheme` props (`EditorApp`, `PagePreview`, `TemplateGallery`)
  or `EditorStore.setSiteTheme(theme | null)`.
- `theme.css` is trusted pack CSS (not validated like `Block.customCss`) and
  counts toward the published CSS budget. Without a theme, output is unchanged.

### Published islands (`IslandDeclaration`, `IslandAllowlist`)

Pure contract for declared published-output islands (opt-in via the gate's
`--islands <allowlist.json>`; strict 0 KB remains the default):

- `validateIslandDeclaration(input)` — validates a declaration
  (`id` matching `^[a-z][a-z0-9_-]{0,63}$`, `name`, `kind`
  `first-party|third-party`, `source` `inline|external`, `purpose`, optional
  `src` HTTPS-only for external and forbidden for inline, optional `consent`
  `analytics|marketing|necessary`, optional positive `maxGzipBytes`); throws
  `IslandDeclarationError` with `invalid_island|invalid_src|invalid_budget`.
- `parseIslandAllowlist(input)` — validates `{ version: 1, islands, maxInlineGzipBytes?,
  maxTotalInlineGzipBytes? }` (max 50 islands, unique ids, total ≥ per-island).
- `effectiveIslandGzipBudget(declaration, allowlist?)` /
  `effectiveTotalIslandGzipBudget(allowlist?)` — defaults 8 KB gzip per inline
  island and 16 KB gzip total inline.
- `isValidIslandId`, `ISLAND_ID_PATTERN`, `ISLAND_MARKER_ATTRIBUTE`
  (`data-venezia-island`), `MAX_ISLANDS_PER_ALLOWLIST` and default constants.
- Islands live outside `SavedPage`; the core never injects pixels/scripts
  automatically. See `docs/publishing.md` and `docs/limitations.md`.

### `createDefaultPage(settings: GlobalSettings): SavedPage`

Creates a clean default page with `schemaVersion: 1` and an empty block list.

### `createDefaultSettings(): GlobalSettings`

Returns the default colors, fonts, typography presets, responsive layout and
page background (the global `background` color token).

### `diffPageVersions(base: SavedPage, current: SavedPage): PageDiff`

Compares a published version (`base`) with the current page. Returns changed
blocks (`added`, `removed`, `modified`, `moved`), affected areas (`type`,
`content`, `styles`, `responsive`, `advanced`, `order`), changed content field
names, and `seoChanged` / `settingsChanged` flags. It never mutates either page.

### `blockRenderers`

Map of block type to Svelte renderer component. Renderers accept `id`, `content`, `styles` and `advanced`.

### `getBlockRenderer(type: string)`

Returns the renderer for a block type, or `undefined` for an unknown type.

### `renderPublishedPage(page: ValidatedPage, settings: GlobalSettings, blockCss?: string): { html, css }`

Produces a standalone HTML string and the CSS for the page. `blockCss` is
optional: when omitted, the shared and per-block stylesheets for the page are
added automatically through `getPageBlockCss()`. Pass a string only to replace
that default (for example, to add custom block CSS).

### `getPageBlockCss(page: Pick<ValidatedPage, 'blocks'>): string`

Returns the shared CSS plus the CSS of every block type used on the page, each
type deduplicated once.

### `getBlockCss(types: Iterable<string>): string`

Lower-level helper: returns shared CSS plus the CSS for the given block types.
Unknown types are ignored.

### `blockCssByType`

Map of `BlockType` to its raw stylesheet. Use it only if you need to assemble
CSS yourself.

---

## Runtime and types (`venezia-builder/core`)

`venezia-builder/core` is the compiled, Svelte-free entry (`dist/core/index.js`
+ `.d.ts`). It works in Node without a bundler:

```ts
import { validatePage, createDefaultSettings } from 'venezia-builder/core';

const page = validatePage(input);
```

It exposes:

- `validatePage`, `PageValidationError`, `ValidatePageOptions`
- `createDefaultPage`, `createDefaultSettings`
- `blockRegistry`, `getBlockSchema`, `createBlockSchemaLookup`,
  `registerBlockSchemas`, `BlockRegistryError`, `BlockRegistryErrorCode`,
  `BlockSchemaLookup`, `BLOCK_TYPES`
- `extractSeo`
- `diffPageVersions`, `valuesEqual`, and diff types (`PageDiff`, `PageBlockDiff`,
  `PageBlockChangeKind`, `PageDiffArea`)
- `compileBlockCss`, `compileGlobalCss`, `compileVisibilityCss`,
  `collectUsedGlobalTokenIds`
- `PAGE_ID_REGEX`, `PAGE_SLUG_REGEX`, `MAX_PAGE_SLUG_LENGTH`, `MAX_PAGE_TITLE_LENGTH`,
  `MAX_PAGE_DESCRIPTION_LENGTH`, `PageRepositoryError`, `isValidPageId`,
  `normalizePageSlug`, `isVersionedPageRepository`
- Types: `SavedPage`, `ValidatedPage`, `Block`, `BlockType`, `BlockSchema`,
  `GlobalSettings`, `GlobalBackground`, `GlobalButtonStyles`, `StyleProps`, `HoverStyleProps`,
  `TransitionProps`, `TransitionEasing`, `AdvancedProps`, `SeoResult`, `JsonLdNode`,
  `GlobalCssOptions`, `PageStatus`, `PageSettings`, `PageSummary`, `PageDocument`,
  `PageWriteInput`, `PageRepository`, `VersionedPageRepository`,
  `PageRepositoryErrorCode`, `IslandDeclaration`, `IslandAllowlist`,
  `IslandKind`, `IslandSource`, `IslandConsent`, `IslandValidationCode`,
  `SiteTheme`, `SiteThemeFont`, `SiteThemeDark`, `SemanticColorToken`,
  `SiteThemeErrorCode`.

The editor's `PropertiesPanel` exposes `Custom CSS` in the **Advanced** tab: it edits
`Block.customCss` through `updateBlockCustomCss(id, value)` (empty clears it), shows the
allowed-declarations hint and displays the localized `invalid_custom_css` error after a
failed validation.

`compileGlobalCss(settings, options?)` emits the `:root` variables. Without
`options` it keeps every color/font token (backwards compatible). When
`usedColorIds`/`usedFontIds` are provided (as `compilePublishedCss()` does), it
prunes unreferenced `--sb-c-*` / `--sb-f-*` tokens while always keeping tokens
referenced by the global background or typography presets. Optional
`options.scopeSelector` (simple class selector) emits `:root` variables, the
`body` rule and heading rules against that scope instead of the document; the
editor uses it to isolate its live canvas (`previewCss`). Published output
does not pass it.
`collectUsedGlobalTokenIds(css)` extracts referenced color/font token ids from
generated CSS (including `var(..., fallback)` uses).

Svelte components (`EditorApp`, `EditorStore`, renderers) live in the package
root and require the `svelte` condition (SvelteKit/Vite).

---

## Editor API (`venezia-builder`)

### `<EditorApp adapter={adapter} repository={repository} pageId={pageId} store={store} mediaAdapter={mediaAdapter} autosave={true} previewUrl={undefined} iframePreview={true} />`

- `adapter?: StorageAdapter` — storage implementation for load/save (single-page mode).
- `repository?: PageRepository` — multi-page repository; when provided, `EditorApp`
  lists pages, loads `pageId` (or the first page), shows the `Pages` panel, autosaves
  drafts through `savePage()` and publishes through `publishPage()` when available.
  Single-page `adapter` and `repository` are independent modes; prefer one.
- `pageId?: string` — initial page id to load when `repository` is provided (falls
  back to the first page or an empty default page if none exists).
- `store?: EditorStore` — store instance; a new one is created if omitted.
- `mediaAdapter?: MediaAdapter` — enables the media picker for image fields.
- `autosave?: boolean` — debounces draft saves to versioned adapters/repository
  (default `true`).
- `previewUrl?: string` — optional consumer-owned read-only route loaded in the
  preview iframe instead of the generated `srcdoc`.
- `iframePreview?: boolean` — when `true` (default), Preview mode renders an
  isolated `PagePreview` iframe; set `false` to keep the legacy in-editor canvas
  as fallback.
- `siteTheme?: SiteTheme | null` — optional site/pack theme applied over page
  settings in the canvas, iframe preview, template gallery and published CSS
  (see `docs/theme-pack.md`).

With `adapter`, `EditorApp` does not load automatically: call `store.load(adapter)`
from `onMount` in your route. With `repository`, `EditorApp` initializes itself
(`store.initializeRepository(repository, pageId)`).

### `<PagePreview page={page} device="desktop" previewUrl={undefined} title={undefined} />`

Optional isolated preview component, also exported from `./editor` and the
package root. Without `previewUrl`, it renders the page into a sandboxed
`srcdoc` iframe (`sandbox=""`, `referrerpolicy="no-referrer"`, no scripts or
forms) using the same block renderers and `compilePublishedCss()` assembly as
`renderPublishedPage()`. The iframe uses real device widths — mobile
`min(390, breakpoint.mobile)`, tablet `breakpoint.tablet`, desktop
`max(1200, containerWidth, breakpoint.tablet + 1)` — so `@media` queries
evaluate against the frame viewport and match the published layout; the wrapper
scrolls horizontally when needed. `previewUrl` swaps `srcdoc` for your own
route, whose authentication and read-only behavior are your responsibility.

### `EditorStore`

Svelte 5 runes-powered store:

- `currentPage`, `selectedBlockId`, `isDirty`, `isLoading`, `isSaving`, `lastError`; `clearError()` resets `lastError` to `null` (used by the pages panel after surfacing a localized page error to avoid a duplicate raw error in the toolbar).
- `canUndo` / `canRedo`, `undo()` / `redo()`.
- `device` — `desktop` / `tablet` / `mobile`; `setDevice(device)`.
- `siteTheme` / `setSiteTheme(theme | null)` — active site/pack theme used for
  `effectiveSettings`, `globalCss` and `previewCss` (the saved page settings are
  not mutated).
- `effectiveStyles(block)` — styles combined for the active device.
- `effectiveHoverStyles(block)` — hover styles combined for the active device (desktop + tablet + mobile cascade).
- `updateBlockStyles()` writes `styles` on desktop and `block.responsive[device]` on tablet/mobile.
- `updateBlockHoverStyles()` writes `styles.hover` on desktop and `responsive[device].hover` on tablet/mobile.
- `validationIssues` — issues from the last failed `save()`/`load()`, with `code`, `path` and `message`. The properties panel maps paths such as `blocks[0].content.ctaUrl` to inline field errors.
- `addBlock(type, parentId?)` — appends at root or inside a container; `removeBlock(id)`, `moveBlocks(from, to)`, `reorderBlocks(blocks)` work on the tree.
- `previewReorderBlocks(blocks)` — updates visual order without committing a history snapshot.
- `globalCss` — compiled `:root` variables.
- `previewCss` - global CSS plus `.sb-<id>` block overrides, scoped to the
  editor canvas (`.canvas-container`) so page/theme rules and extension CSS
  (`@scope`) never style the editor chrome. `globalCss` stays the unscoped
  `:root`-based global CSS.
- `save(adapter)` validates before saving; `load(adapter)` validates on load.
- `saveDraft(adapter)`, `publish(adapter)`, `loadDraft(adapter)` — draft and
  publish flow for versioned adapters.
- `pages`, `currentPageId`, `pageSettings`, `isLoadingPages` — multi-page state.
- `initializeRepository(repository, preferredPageId?)` — lists pages and loads
  the requested/first page (resuming its draft if present); `loadPages(repository)`
  refreshes the list.
- `openRepositoryPage(repository, id)` — saves dirty edits as a draft first, then
  loads the page (resuming its draft if present);
  `createRepositoryPage(repository, { slug, title?, description? })` creates
  a page (preserving unsaved edits when creating the first page) and makes it
  current; `duplicateRepositoryPage(repository, sourceId, { slug, title?, description? })`
  clones a page's content/SEO (saving dirty source edits as draft first) into a
  new page with a new id/slug and opens the copy;
  `updateRepositoryPageMetadata(repository, id, { slug, title, description })`
  updates an existing page's slug/title/description (syncing `seo.title`/`seo.description`
  and validating unique slugs); `saveRepositoryPage(repository)` saves the current
  page as a per-page draft when `saveDraft` exists (otherwise falls back to
  `savePage`); `publishRepositoryPage(repository)` publishes the current page,
  records a version and discards the draft; `loadRepositoryDraft(repository, pageId)`
  loads a stored draft; `discardRepositoryDraft(repository, pageId)` removes
  the draft (reloading the published page if it is active); `deleteRepositoryPage(repository, id)` deletes with
  version/draft cascade and falls back to the remaining page or a blank page.
- `exportRepositoryBackup(repository)` saves pending edits as a draft when needed and
  returns a JSON backup of every page (metadata, committed content, stored draft and
  version history with snapshots, labels, ids and timestamps) or `null` on failure;
  `importRepositoryBackup(repository, text)` validates the backup fail-closed
  (8 MB / 200 pages / 200 versions per page, validated pages; format v1 and v2 accepted),
  rejects slug conflicts without changing existing pages, restores published/draft pages,
  drafts and versions with new page ids (subject to the repository `maxVersions`
  retention; requires `importVersion` and, for published pages with history,
  `publishPage`/`deleteVersion`), and rolls back pages created if a write fails.
- `loadVersions(adapter)`, `versions`, `restoreVersion(adapter, id)`,
  `compareVersion(adapter, id)` — persistent published history and read-only
  diff against the current page.
- `loadRepositoryVersions(repository, pageId)`,
  `restoreRepositoryVersion(repository, pageId, versionId)`,
  `compareRepositoryVersion(repository, pageId, versionId)`,
  `deleteRepositoryVersion(repository, pageId, versionId)`,
  `renameRepositoryVersion(repository, pageId, versionId, label)`,
  `loadRepositoryDraft(repository, pageId)` and
  `discardRepositoryDraft(repository, pageId)` — equivalent per-page history and
  draft operations for `PageRepository`/`VersionedPageRepository`.
- `applyTemplate(page)` — validates and loads a starter template as the current
  page, with undo support.
- `updateSeo(patch)` — updates title, description, canonical, language and Open
  Graph metadata.

---

## Storage Adapters

### `LocalStorageAdapter` (`venezia-builder/adapters/localStorage`)

Browser `localStorage` adapter implementing `StorageAdapter`.

```ts
import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';

const adapter = new LocalStorageAdapter({ key: 'storage_key' });
```

### `SupabaseAdapter` (`venezia-builder/adapters/supabase`)

Structural adapter for an authenticated Supabase client. It does **not** import
`@supabase/supabase-js`; you pass a client that implements `from(table).select().eq().maybeSingle()`
and `from(table).upsert()`. RLS and the user session stay under your control.

```ts
import { createSupabaseAdapter } from 'venezia-builder/adapters/supabase';

const adapter = createSupabaseAdapter({
  client: supabase,
  table: 'pages',
  pageId: 'home',
});
```

Use `SupabaseAdapter` directly if you prefer `new SupabaseAdapter(options)`.

### `VersionedStorageAdapter` / drafts and versions

`LocalStorageAdapter` also implements the optional `VersionedStorageAdapter`
contract:

```ts
interface VersionedStorageAdapter extends StorageAdapter {
  loadDraft?(): Promise<SavedPage | null>;
  saveDraft?(validated: ValidatedPage): Promise<void>;
  publish?(validated: ValidatedPage): Promise<void>;
  listVersions?(): Promise<PageVersionInfo[]>;
  loadVersion?(id: string): Promise<SavedPage | null>;
  deleteVersion?(id: string): Promise<void>;
  renameVersion?(id: string, label: string): Promise<void>;
}
```

`LocalStorageAdapter` stores:

- published page at the configured key;
- autosaved draft at `<key>:draft`;
- version metadata index at `<key>:versions` (no page snapshots);
- each version snapshot at `<key>:version:<id>`, loaded on demand;
- up to the last 20 published versions (configurable with `maxVersions`, 1–100).
  Pruning deletes the index entry and the old snapshot key.

Legacy inline histories stored as `{ info, page }[]` under `<key>:versions` are
migrated on read: snapshots are written first and the index is rewritten last,
so a failed migration leaves the previous index intact.

Quota failures (`QuotaExceededError`) are reported as `StorageQuotaError`, a
subclass of `StorageUnavailableError`. The adapter fails closed and never
silently evicts the oldest version when storage is full: a failed snapshot
write keeps the previous index and versions, a failed index write removes the
new snapshot, and a failed version append during `publish()` restores the
previous published page and keeps the draft. The editor shows the error in
`lastError`; free space or delete versions and retry. Retention pruning only
removes the oldest snapshot after the new snapshot and index are persisted.

`PageVersionInfo` includes `id`, `createdAt`, `status`, optional `label`, and
`blockCount`. `renameVersion(id, label)` updates only the index; labels are
trimmed, capped at `MAX_VERSION_LABEL_LENGTH` (80), and an empty label clears
it. `deleteVersion(id)` removes both the index entry and its snapshot. The
version panel shows the current page size, editable labels, and lets you
compare, restore or delete individual versions.

Other adapters can implement the same optional methods. `EditorApp` only shows
draft/history controls when it detects a versioned adapter; otherwise
`Publish` falls back to `save()`.

### `PageRepository` and `LocalPageRepository` (`venezia-builder/adapters/localPages`)

Multi-page persistence is a separate, additive contract. `SavedPage`,
`ValidatedPage` and `StorageAdapter` are unchanged:

```ts
interface PageRepository {
  listPages(): Promise<PageSummary[]>;
  loadPage(id: string): Promise<PageDocument | null>;
  savePage(id: string, input: PageWriteInput): Promise<PageSettings>;
  deletePage(id: string): Promise<void>;
  listVersions(pageId: string): Promise<PageVersionInfo[]>;
  loadVersion(pageId: string, versionId: string): Promise<SavedPage | null>;
}
```

`PageWriteInput` carries a validated `page: ValidatedPage` plus `slug` and optional
`title`/`description`. Slugs are trimmed, lowercased, matched against
`^[a-z0-9]+(?:-[a-z0-9]+)*$` (1–80 characters) and unique across pages
(`slug_taken`). Page ids match `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. Errors are
`PageRepositoryError` with typed codes (`invalid_page_id`, `invalid_slug`,
`slug_taken`, `invalid_settings`, `page_not_found`, `storage_unavailable`,
`storage_read`, `quota_exceeded`). The optional `VersionedPageRepository`
extension adds `publishPage` (marks the page published and records a version per
page), per-page drafts (`loadDraft`, `saveDraft`, `discardDraft`), `deleteVersion`,
`renameVersion` and `importVersion(pageId, info, page)` (stores a version snapshot with
the supplied `PageVersionInfo` id/timestamp/status/label/blockCount; repositories keep
versions newest-first so callers restoring a full history import oldest first, and
retention still applies).

`LocalPageRepository` implements the contract over `StorageLike` (dependency
injectable, same as `LocalStorageAdapter`) with configurable `prefix`
(`venezia_pages` by default), `legacyKey`, `legacyPageId`, `legacySlug` and
`maxVersions` (1–100, default 20):

```ts
import { LocalPageRepository } from 'venezia-builder/adapters/localPages';

const repository = new LocalPageRepository({ prefix: 'site_pages' });
const pages = await repository.listPages();
const document = await repository.loadPage('home');
```

Storage layout: `<prefix>:index` stores page summaries only, `<prefix>:page:<id>`
stores each published/current `SavedPage`, `<prefix>:draft:<id>` stores that
page's unpublished draft, `<prefix>:versions:<pageId>` stores that page's version
index and `<prefix>:version:<pageId>:<versionId>` stores snapshots. `saveDraft`
writes only the draft key (validating id/page existence/slug) without touching
the published page or the index; `publishPage` and `deletePage` remove the draft
on success/cascade, while a failed publish rollback keeps it. Deleting a page
removes its index entry and cascades its content/draft/version keys without
affecting other pages. Index/content/draft/snapshot corruption fails closed with
`storage_read`; quota exhaustion fails with `quota_exceeded` and rolls back the
page/index to their previous values (a quota failure writing a draft preserves
the previous draft). When the index does not exist yet and the legacy
single-page key (`venezia_saved_page` by default) contains a `SavedPage`, it is
migrated to page `home` with slug `home`; the legacy key is preserved and an
existing index (even `[]`) prevents re-migration.

`EditorApp` integrates the repository through an optional `repository` prop
(plus optional `pageId`): it shows a `Pages` panel to list, create, edit
metadata (slug/title/description inline), duplicate (new id/slug with copied
content), open and delete pages (two-step delete), initializes the store from the repository, autosaves via `saveDraft()`
when available (otherwise `savePage()`) and publishes via `publishPage()` when
available (the page index then records `status: 'published'`, records a per-page
version and discards the draft). Opening/reloading a page resumes its draft if
one exists. When a page is active and the repository is present, the toolbar
`History` button opens `VersionsPanel` for that page: it lists
`listVersions(pageId)`, shows the per-page `Draft` card with `Open draft` and
`Discard draft` (two-step confirmation; clears the stored draft and restores the
published page) when a draft exists, compares via `loadVersion(pageId, versionId)` + `diffPageVersions`,
restores a snapshot into the editor (dirty; publish to make it current), and
renames or deletes versions when the repository implements
`renameVersion`/`deleteVersion`. Domains, routing, auth and tenancy remain the
consumer's responsibility.

---

## Templates (`venezia-builder/templates/*.json`)

The four starter pages ship with the package and can be imported directly:

```ts
import traditionalGym from 'venezia-builder/templates/traditional_gym.json';
import { validatePage } from 'venezia-builder/renderer';

const page = validatePage(traditionalGym);
```

The editor also exposes them through the template gallery (live preview and
apply with undo). Programmatically:

```ts
import { blockTemplates } from 'venezia-builder/renderer';

const template = blockTemplates.find((item) => item.id === 'crossfit_box');
store.applyTemplate(template!.page);
```

Always run imported JSON through `validatePage()` before saving it. Templates
are data, not trusted code, and may lag behind schema changes.

Exported pages include `schemaVersion: 1`. JSON import rejects payloads above
512 KB before `JSON.parse()`; the template gallery checks `file.size` before
reading the file. Unsupported `schemaVersion` values fail closed with
`PageValidationError`, so future format migrations must run before
`validatePage()`.

---

## SEO

`extractSeo(blocks, settings)` is exported from the package root and is called by
`EditorStore.save()`. `renderPublishedPage` emits the resulting description,
Open Graph tags, canonical URL and `lang`; JSON-LD nodes receive
`@context`. See `docs/publishing.md`.

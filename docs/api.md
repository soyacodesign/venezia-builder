# API Reference

## Entries

- `venezia-builder/editor` — `EditorApp`, `EditorStore`, media adapters and i18n.
- `venezia-builder/renderer` — SSR renderers, `renderPublishedPage`, CSS helpers,
  templates and validation.
- `venezia-builder` — combined export kept for backwards compatibility.

## Public API (`venezia-builder`)

### `validatePage(input: unknown): ValidatedPage`

Validates unknown input against the strict schema. Returns a branded `ValidatedPage` or throws `PageValidationError` with machine-readable issues. Block content and repeater items reject unknown fields (`unknown_property`).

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

- `validatePage`, `PageValidationError`
- `createDefaultPage`, `createDefaultSettings`
- `blockRegistry`, `getBlockSchema`, `BLOCK_TYPES`
- `extractSeo`
- `diffPageVersions`, `valuesEqual`, and diff types (`PageDiff`, `PageBlockDiff`,
  `PageBlockChangeKind`, `PageDiffArea`)
- `compileBlockCss`, `compileGlobalCss`, `compileVisibilityCss`
- Types: `SavedPage`, `ValidatedPage`, `Block`, `BlockType`, `BlockSchema`,
  `GlobalSettings`, `GlobalBackground`, `StyleProps`, `HoverStyleProps`,
  `TransitionProps`, `TransitionEasing`, `AdvancedProps`, `SeoResult`, `JsonLdNode`.

Svelte components (`EditorApp`, `EditorStore`, renderers) live in the package
root and require the `svelte` condition (SvelteKit/Vite).

---

## Editor API (`venezia-builder`)

### `<EditorApp adapter={adapter} store={store} mediaAdapter={mediaAdapter} autosave={true} />`

- `adapter?: StorageAdapter` — storage implementation for load/save.
- `store?: EditorStore` — store instance; a new one is created if omitted.
- `mediaAdapter?: MediaAdapter` — enables the media picker for image fields.
- `autosave?: boolean` — debounces draft saves to versioned adapters (default `true`).

`EditorApp` does not load automatically. Call `store.load(adapter)` from `onMount` in your route.

### `EditorStore`

Svelte 5 runes-powered store:

- `currentPage`, `selectedBlockId`, `isDirty`, `isLoading`, `isSaving`, `lastError`.
- `canUndo` / `canRedo`, `undo()` / `redo()`.
- `device` — `desktop` / `tablet` / `mobile`; `setDevice(device)`.
- `effectiveStyles(block)` — styles combined for the active device.
- `effectiveHoverStyles(block)` — hover styles combined for the active device (desktop + tablet + mobile cascade).
- `updateBlockStyles()` writes `styles` on desktop and `block.responsive[device]` on tablet/mobile.
- `updateBlockHoverStyles()` writes `styles.hover` on desktop and `responsive[device].hover` on tablet/mobile.
- `validationIssues` — issues from the last failed `save()`/`load()`, with `code`, `path` and `message`. The properties panel maps paths such as `blocks[0].content.ctaUrl` to inline field errors.
- `addBlock(type, parentId?)` — appends at root or inside a container; `removeBlock(id)`, `moveBlocks(from, to)`, `reorderBlocks(blocks)` work on the tree.
- `previewReorderBlocks(blocks)` — updates visual order without committing a history snapshot.
- `globalCss` — compiled `:root` variables.
- `previewCss` — global CSS plus `.sb-<id>` block overrides.
- `save(adapter)` validates before saving; `load(adapter)` validates on load.
- `saveDraft(adapter)`, `publish(adapter)`, `loadDraft(adapter)` — draft and
  publish flow for versioned adapters.
- `loadVersions(adapter)`, `versions`, `restoreVersion(adapter, id)`,
  `compareVersion(adapter, id)` — persistent published history and read-only
  diff against the current page.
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
}
```

`LocalStorageAdapter` stores:

- published page at the configured key;
- autosaved draft at `<key>:draft`;
- the last 20 published versions at `<key>:versions` (configurable with
  `maxVersions`, 1–100).

`PageVersionInfo` includes `id`, `createdAt`, `status`, optional `label` and
`blockCount`. The version panel shows the current page size and lets you compare,
restore or delete individual versions.

Other adapters can implement the same optional methods. `EditorApp` only shows
draft/history controls when it detects a versioned adapter; otherwise
`Publish` falls back to `save()`.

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

---

## SEO

`extractSeo(blocks, settings)` is exported from the package root and is called by
`EditorStore.save()`. `renderPublishedPage` emits the resulting description,
Open Graph tags, canonical URL and `lang`; JSON-LD nodes receive
`@context`. See `docs/publishing.md`.

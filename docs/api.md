# API Reference

## Public API (`venezia-builder`)

### `validatePage(input: unknown): ValidatedPage`

Validates unknown input against the strict schema. Returns a branded `ValidatedPage` or throws `PageValidationError` with machine-readable issues.

### `createDefaultPage(settings: GlobalSettings): SavedPage`

Creates a clean default page with `schemaVersion: 1` and an empty block list.

### `createDefaultSettings(): GlobalSettings`

Returns the default colors, fonts, typography presets and responsive layout.

### `blockRenderers`

Map of block type to Svelte renderer component. Renderers accept `id`, `content`, `styles` and `advanced`.

### `getBlockRenderer(type: string)`

Returns the renderer for a block type, or `undefined` for an unknown type.

### `renderPublishedPage(page: ValidatedPage, settings: GlobalSettings, blockCss: string)`

Advanced API for the publish flow. Produces a standalone HTML string and the CSS for the page. The caller must aggregate the block stylesheets; use `scripts/publish.mjs` as the reference implementation.

---

## Types (`venezia-builder/core`)

`venezia-builder/core` exports **types only**:

- `SavedPage`, `ValidatedPage`
- `Block`, `BlockType`, `BlockSchema`
- `GlobalSettings`, `StyleProps`, `AdvancedProps`
- `SeoResult`, `JsonLdNode`

For runtime functions use the package root.

---

## Editor API (`venezia-builder`)

### `<EditorApp adapter={adapter} store={store} />`

- `adapter?: StorageAdapter` — storage implementation for load/save.
- `store?: EditorStore` — store instance; a new one is created if omitted.

`EditorApp` does not load automatically. Call `store.load(adapter)` from `onMount` in your route.

### `EditorStore`

Svelte 5 runes-powered store:

- `currentPage`, `selectedBlockId`, `isDirty`, `isLoading`, `isSaving`, `lastError`.
- `canUndo` / `canRedo`, `undo()` / `redo()`.
- `addBlock(type)`, `removeBlock(id)`, `moveBlocks(from, to)`, `reorderBlocks(blocks)`.
- `previewReorderBlocks(blocks)` — updates visual order without committing a history snapshot.
- `globalCss` — compiled `:root` variables.
- `previewCss` — global CSS plus `.sb-<id>` block overrides.
- `save(adapter)` validates before saving; `load(adapter)` validates on load.

---

## Storage Adapters

### `LocalStorageAdapter` (`venezia-builder/adapters/localStorage`)

Browser `localStorage` adapter implementing `StorageAdapter`.

```ts
import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';

const adapter = new LocalStorageAdapter({ key: 'storage_key' });
```

### `SupabaseAdapter`

The Supabase adapter source exists in `adapters/supabaseAdapter.ts`, but it is **not exported by the package yet** in 0.1.0. Do not import `venezia-builder/adapters/supabaseAdapter` until it is added to `exports`. Track this in `STATUS.md`.

---

## SEO

`extractSeo(blocks, settings)` is exported from the package root and is called by
`EditorStore.save()`. `renderPublishedPage` emits the resulting description,
Open Graph tags, canonical URL and `lang`; JSON-LD nodes receive
`@context`. See `docs/publishing.md`.

# API Reference

## Core API (`venezia-builder/core` or `venezia-builder`)

### `validatePage(input: unknown): ValidatedPage`
Validates unknown input against the strict schema. Returns an immutable `ValidatedPage` or throws `PageValidationError` with specific machine-readable issues.

### `createDefaultPage(settings: GlobalSettings): SavedPage`
Creates a clean default page with `schemaVersion: 1` and empty blocks array.

### `createDefaultSettings(): GlobalSettings`
Returns default typography presets, colors, and responsive layout configuration.

### `extractSeo(page: SavedPage): SeoData`
Extracts SEO title, description, Open Graph tags, and structured JSON-LD data (e.g. `FAQPage`, `LocalBusiness`).

---

## Editor API (`venezia-builder`)

### `<EditorApp adapter={adapter} store={store} />`
The primary visual editor component:
- `adapter?: StorageAdapter`: Storage implementation for saving and loading.
- `store?: EditorStore`: Store instance managing state and history.

### `EditorStore`
Reactive store powered by Svelte 5 runes:
- `currentPage`: Current page state.
- `selectedBlockId`: ID of active block in properties panel.
- `isDirty`: Flag indicates unsaved changes.
- `canUndo` / `canRedo`: History state flags.
- `undo()` / `redo()`: History navigation methods.
- `addBlock(type)` / `removeBlock(id)` / `moveBlocks(from, to)`: Block manipulation methods.

---

## Storage Adapters

### `LocalStorageAdapter` (`venezia-builder/adapters/localStorage`)
Browser `localStorage` adapter implementing `StorageAdapter`.

```ts
import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
const adapter = new LocalStorageAdapter('storage_key');
```

### `SupabaseAdapter` (`venezia-builder/adapters/supabaseAdapter`)
Pure dependency-injected adapter for Supabase client instances.

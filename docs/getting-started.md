# Getting Started with Venezia Builder

This guide explains how to install and integrate `venezia-builder` in a SvelteKit application.

## 1. Installation

Ensure your project uses Node 22+ and Svelte 5 (`svelte` is a peer dependency, not bundled):

```bash
pnpm add venezia-builder
```

## 2. Setting Up the Editor

In `src/routes/admin/builder/+page.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { EditorApp, EditorStore } from 'venezia-builder/editor';
  import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
  import 'venezia-builder/styles.css';

  const adapter = new LocalStorageAdapter({ key: 'gym_page_v1' });
  const store = new EditorStore();

  onMount(() => {
    store.load(adapter);
  });
</script>

<EditorApp {adapter} {store} />
```

`EditorApp` does not load data by itself. Call `store.load(adapter)` once on mount.
`LocalStorageAdapter` implements the optional draft/version methods, so the
editor enables autosave and the history panel automatically. Other adapters can
implement `VersionedStorageAdapter` to get the same controls.

### Keyboard shortcuts

- `Ctrl+Z` / `Cmd+Z`: undo.
- `Ctrl+Shift+Z` / `Ctrl+Y` / `Cmd+Shift+Z`: redo.
- `Ctrl+D` / `Cmd+D`: duplicate the selected block.
- `Delete` / `Backspace`: delete the selected block.
- `Esc`: deselect the block.
- Shortcuts are ignored while typing in inputs, textareas, selects or contenteditable elements, and while a modal is open.

## 3. Rendering Published Pages (0 KB JS)

In your public route `src/routes/[slug]/+page.svelte`:

```svelte
<script lang="ts">
  import { blockRenderers } from 'venezia-builder/renderer';
  import type { ValidatedPage } from 'venezia-builder/core';
  import 'venezia-builder/styles.css';

  let { data }: { data: { page: ValidatedPage } } = $props();
</script>

<svelte:head>
  <title>{data.page.seo.title}</title>
  <meta name="description" content={data.page.seo.description} />
</svelte:head>

<main class="page-content">
  {#each data.page.blocks as block (block.id)}
    {@const Renderer = blockRenderers[block.type]}
    {#if Renderer}
      <Renderer
        id={block.id}
        content={block.content}
        styles={block.styles}
        advanced={block.advanced}
      />
    {/if}
  {/each}
</main>
```

This route renders the Svelte components. For a fully static HTML + CSS artifact, use the publish script. `renderPublishedPage()` is available and pulls the block CSS automatically; pass a third argument only to override it.

### JSON-LD

The static publish flow serializes `page.seo.jsonLd` into
`<script type="application/ld+json">` and escapes `<` as `\u003c`.
For an SSR route, use a trusted serializer or the static publish flow; do **not**
render user content with `{@html}`.

## 4. Validating Data

In `+page.server.ts`, retrieve and validate stored pages:

```ts
import { validatePage } from 'venezia-builder/renderer';
import { error } from '@sveltejs/kit';

export async function load({ params }) {
  const rawData = await fetchPageFromDb(params.slug);
  if (!rawData) throw error(404, 'Page not found');

  const page = validatePage(rawData);
  return { page };
}
```

`validatePage` is the only producer of `ValidatedPage`; reject invalid data before rendering.

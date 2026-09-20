# Getting Started with Venezia Builder

This guide explains how to install and integrate `venezia-builder` in your SvelteKit application.

## 1. Installation

Ensure your project uses Node 22+ and Svelte 5:

```bash
pnpm add venezia-builder
```

## 2. Setting Up the Editor

In `src/routes/admin/builder/+page.svelte`:

```svelte
<script lang="ts">
  import { EditorApp, EditorStore } from 'venezia-builder';
  import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
  import 'venezia-builder/styles.css';

  const adapter = new LocalStorageAdapter('gym_page_v1');
  const store = new EditorStore();

  $effect(() => {
    store.load(adapter);
  });
</script>

<EditorApp {adapter} {store} />
```

### Keyboard Shortcuts
- `Ctrl+Z` / `Cmd+Z`: Undo
- `Ctrl+Shift+Z` / `Ctrl+Y` / `Cmd+Shift+Z`: Redo

## 3. Rendering Published Pages (0 KB JS)

In your public route `src/routes/[slug]/+page.svelte`:

```svelte
<script lang="ts">
  import { blockRenderers } from 'venezia-builder';
  import type { ValidatedPage } from 'venezia-builder/core';
  import 'venezia-builder/styles.css';

  let { data }: { data: { page: ValidatedPage } } = $props();
</script>

<svelte:head>
  <title>{data.page.seo.title}</title>
  <meta name="description" content={data.page.seo.description} />
  {#if data.page.seo.jsonLd?.length}
    {@html `<script type="application/ld+json">${JSON.stringify(data.page.seo.jsonLd)}</script>`}
  {/if}
</svelte:head>

<main class="page-content">
  {#each data.page.blocks as block (block.id)}
    {@const Renderer = blockRenderers[block.type]}
    {#if Renderer}
      <Renderer content={block.content} styles={block.styles} id={block.id} />
    {/if}
  {/each}
</main>
```

In `+page.server.ts`, retrieve and validate stored pages:

```ts
import { validatePage } from 'venezia-builder';
import { error } from '@sveltejs/kit';

export async function load({ params }) {
  const rawData = await fetchPageFromDb(params.slug);
  if (!rawData) throw error(404, 'Page not found');

  // Strict fail-closed validation
  const page = validatePage(rawData);
  return { page };
}
```

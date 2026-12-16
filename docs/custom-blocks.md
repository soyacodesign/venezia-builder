# Custom Blocks Guide

This guide describes how to add a block inside a Venezia Builder checkout.

> Custom blocks are **not a public plugin API yet**. In 0.1.x the block list is a
> closed allowlist (`BLOCK_TYPES`). Adding a block means changing the core,
> adding tests and updating both registries. The schema-driven editor and the
> extensible registry remain internal roadmap items.

## Requirements

1. **No client scripts**: no `<script>` tags, no inline handlers (`on*=`), no `{@html}`.
2. **Semantic HTML**: use headings according to `content.headingLevel`, and semantic elements (`section`, `article`, `figure`, etc.).
3. **Safe CSS**: use `.sb-<type>` and `.sb-<id>` classes; no raw user values or CSS functions.
4. **Images**: HTTPS `src`, non-empty `alt`, positive `width`/`height`.
5. **Tests**: schema, renderer, CSS and registry coverage.

## 1. Define the block schema

`core/blocks/<type>/schema.ts` — the real shape is `BlockSchema`, not
`BlockSchemaDefinition`:

```ts
import type { BlockSchema } from '../../types/schema.js';

export const bannerSchema: BlockSchema = {
  type: 'banner',
  label: 'Banner',
  icon: 'layout',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Special Offer',
    },
    {
      name: 'badge',
      label: 'Badge',
      type: 'text',
      defaultValue: 'Limited Time',
    },
  ],
  defaults: {
    title: 'Special Offer',
    badge: 'Limited Time',
  },
};
```

`properties` drives the schema-driven editor and `validatePage` builds a strict
Zod schema from it. Any content key not declared in `properties` (or in a
repeater's `itemFields`) fails with `unknown_property`, so keep defaults,
templates and fixtures aligned with the schema.

## 2. Implement the SSR renderer

`svelte/blocks/<type>/<Type>Renderer.svelte`:

```svelte
<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: { title: string; badge?: string };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
</script>

<section
  id={advanced?.anchorId ?? id}
  class={`sb-banner ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  {#if content.badge}
    <span class="sb-banner-badge">{content.badge}</span>
  {/if}
  <h2>{content.title}</h2>
</section>
```

CSS goes in `svelte/blocks/<type>/<type>.styles.css`, not in a `<style>` block.

## 3. Register the block

1. Add the type to `BLOCK_TYPES` in `core/types/schema.ts`.
2. Add the schema to `core/blocks/registry.ts`.
3. Add the renderer to `svelte/blocks/registry.ts`.
4. Add the stylesheet and import it in `svelte/blocks/blocks.css`.
5. Add tests and run `pnpm verify`.

Changing `BLOCK_TYPES` is an architecture change: write the motivation first and
get approval before coding.

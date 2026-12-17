# Custom Blocks Guide

Venezia Builder ships 35 built-in blocks and lets an application or private pack
register additional blocks at runtime without modifying the core.

> The built-in `BLOCK_TYPES` list is still the default allowlist. Extra block
> types are only accepted after their schema is registered explicitly through
> `registerBlockPack()` or supplied per call with `validatePage(data, { blocks })`.

## Requirements

1. **No client scripts**: no `<script>` tags, no inline handlers (`on*=`), no `{@html}`.
2. **Semantic HTML**: use headings according to `content.headingLevel`, and semantic elements (`section`, `article`, `figure`, etc.).
3. **Safe CSS**: use `.sb-<type>` and `.sb-<id>` classes; no raw user values or CSS functions.
4. **Images**: HTTPS `src`, non-empty `alt`, positive `width`/`height`.
5. **Tests**: schema, renderer, CSS and registry coverage.

## 1. Define the block schema

A schema uses the same `BlockSchema` shape as built-in blocks:

```ts
import type { BlockSchema } from 'venezia-builder/core';

export const bannerSchema: BlockSchema = {
  type: 'banner',
  label: 'Banner',
  icon: 'megaphone',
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

Schema rules enforced at registration:

- `type` must match `^[a-z][a-z0-9_]{0,63}$` and cannot collide with a built-in
  block or another registered/pack block.
- `label` and `icon` must be non-empty; `category` must be
  `layout | content | media | form`; `properties` is an array with unique names
  and valid `PropertyType` values; `defaults` must be a plain object.
- Repeaters cannot contain nested repeaters.

`properties` drives the generic schema editor and `validatePage` builds a strict
Zod schema from it. Any content key not declared in `properties` (or in a
repeater's `itemFields`) fails with `unknown_property`, so keep defaults,
templates and fixtures aligned with the schema.

## 2. Implement the SSR renderer

```svelte
<script lang="ts">
  import type { StyleProps, AdvancedProps } from 'venezia-builder/core';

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

Renderers receive the same props as built-in renderers: `id`, `content`,
`styles`, `advanced` and `children`. CSS goes in a plain `.css` string/file
(import it with `?raw`), not in a `<style>` block inside the renderer.

## 3. Register the block pack

Call `registerBlockPack()` once at app start (before validating pages or
mounting `EditorApp`). It registers the schema, renderer, optional CSS, optional
custom editor and adds the block to the palette catalog atomically:

```ts
import { registerBlockPack } from 'venezia-builder/renderer';
import { bannerSchema } from './banner/schema';
import BannerRenderer from './banner/BannerRenderer.svelte';
import bannerCss from './banner/banner.styles.css?raw';

const dispose = registerBlockPack([
  {
    schema: bannerSchema,
    renderer: BannerRenderer,
    css: bannerCss,
    // editor: BannerEditor, // optional; otherwise the generic schema editor is used
  },
]);
```

What registration enables:

- `validatePage(page)` accepts `banner` blocks using the strict schema.
- `renderPublishedPage()` renders the block at top level and inside
  `container` children.
- `getBlockCss()` / `getPageBlockCss()` include the extension CSS; the editor
  canvas and template preview inject it automatically.
- `EditorApp` / `EditorStore` can add the block (`addBlock('banner')`) with its
  schema defaults and edit it from the palette.
- Palette catalog: custom blocks are appended to the group matching their
  category (`layout → layout`, `content → content`, `media → media`,
  `form → form`). Unknown label/property strings fall back to the schema source
  text; translate pack block/category/property labels with
  `registerSchemaLabels({ blocks: { 'Promo Banner': { en: 'Promo Banner', es: 'Banner promo' } }, properties: { … } })`.

Collisions or invalid schemas throw `BlockRegistryError` (`invalid_block_schema`,
`invalid_block_extension`, `block_type_exists`) and leave no partial state. The
returned disposer removes everything that call registered (useful for tests and
HMR).

### Optional custom editor

If the generic `SchemaField` editor is not enough, provide an `editor`
component with this contract:

```ts
interface BlockEditorProps {
  content: Record<string, unknown>;
  onchange: (content: Record<string, unknown>) => void;
  errors?: ReadonlyMap<string, string>;
}
```

## 4. Validation without global registration

For isolated validation (SSR with multiple packs or tests), pass the schemas
directly:

```ts
import { validatePage } from 'venezia-builder/core';

const validated = validatePage(input, { blocks: [bannerSchema] });
```

With `options.blocks`, validation uses built-ins plus those schemas **only for
that call** (it does not include globally registered pack schemas). In a
SvelteKit app, call `registerBlockPack()` once during server/app startup before
validating pages, rendering pages or mounting `EditorApp`.

## 5. Trust boundary and limits

- The extension `css`, renderer and editor are **trusted application code**
  supplied by the developer/pack, not end-user content. They are not passed
  through the content `customCss` parser; the pack is responsible for keeping
  published output at 0 KB JS (`no <script>`, no inline handlers, no `{@html}`)
  and within its own CSS budget.
- `content` and `Block.customCss` for pack blocks are still validated with the
  same strict rules as built-in blocks.
- Packs live outside the MIT core; the core does not contain product-specific
  logic.
- Built-in output gates in this repository audit the built-in fixture; a
  consumer adding packs should run its own output/axe/performance checks.

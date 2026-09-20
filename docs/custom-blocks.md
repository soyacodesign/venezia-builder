# Custom Blocks Guide

How to create custom blocks in `venezia-builder`.

## Requirements for Custom Blocks

To guarantee the **0 KB Client JS** invariant and strict security standards, custom blocks must obey the following contracts:

1. **No Client-side Scripts**: Do not use `<script>` tags (except LD+JSON in SEO) or inline event handlers (`on*=`).
2. **Accessible Semantics**:
   - Use headings according to `content.headingLevel` or `level` prop.
   - Use semantic tags (`<section>`, `<article>`, `<header>`, `<footer>`, `<figure>`).
3. **Fail-Closed CSS**:
   - Class names must follow the `sb-<blockType>` and `sb-${id}` convention.
   - External styles must be authored without arbitrary user-injected values.

## Step-by-Step Implementation

### 1. Define Schema (`core/blocks/<type>/schema.ts`)
```ts
import { z } from 'zod';
import type { BlockSchemaDefinition } from '../../types/schema';

export const BannerSchema = z.object({
  title: z.string().max(100),
  badge: z.string().max(30).optional()
});

export const bannerDefinition: BlockSchemaDefinition = {
  type: 'banner',
  category: 'content',
  schema: BannerSchema,
  defaults: {
    title: 'Special Offer',
    badge: 'Limited Time'
  }
};
```

### 2. Implement Svelte 5 SSR Renderer (`svelte/blocks/<type>/<Type>Renderer.svelte`)
```svelte
<script lang="ts">
  import type { StyleProps } from '../../../core/types/styles';

  interface Props {
    id?: string;
    content: {
      title: string;
      badge?: string;
    };
    styles?: StyleProps;
  }

  let { id = 'banner', content, styles }: Props = $props();
</script>

<section class={`sb-banner sb-${id}`} id={id}>
  {#if content.badge}
    <span class="sb-banner-badge">{content.badge}</span>
  {/if}
  <h2>{content.title}</h2>
</section>
```

### 3. Register in Block Registries
Add the schema to `core/blocks/registry.ts` and the renderer component to `svelte/blocks/registry.ts`.

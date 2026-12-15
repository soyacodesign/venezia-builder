<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps, ImageValue } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: { title?: string; headingLevel?: number; image?: ImageValue | null; caption?: string };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-image ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-image-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-image-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.image?.src}
      <figure class="sb-image-figure">
        <img
          src={content.image.src}
          alt={content.image.alt}
          width={content.image.width}
          height={content.image.height}
          loading="lazy"
          decoding="async"
          class="sb-image-img"
        />
        {#if content.caption}
          <figcaption class="sb-image-caption sb-type-body">{content.caption}</figcaption>
        {/if}
      </figure>
    {/if}
  </div>
</section>

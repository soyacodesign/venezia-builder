<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import type { ImageValue } from '../../../core/types/schema';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      images?: Array<ImageValue & { id?: string }>;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-gallery ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-gallery-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-gallery-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-gallery-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if content.images && content.images.length > 0}
      <div class="sb-gallery-grid">
        {#each content.images as img (img.id ?? img.src)}
          <figure class="sb-gallery-figure">
            <img
              src={img.src}
              alt={img.alt}
              width={img.width}
              height={img.height}
              loading="lazy"
              decoding="async"
              class="sb-gallery-img"
            />
          </figure>
        {/each}
      </div>
    {/if}
  </div>
</section>

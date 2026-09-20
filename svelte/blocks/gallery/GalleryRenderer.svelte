<script lang="ts">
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

<section
  id={id}
  class={`sb-gallery ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-gallery-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-gallery-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-gallery-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-gallery-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-gallery-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-gallery-title">{content.title}</h5>
      {:else}
        <h6 class="sb-gallery-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-gallery-subtitle">{content.subtitle}</p>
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
              class="sb-gallery-img"
            />
          </figure>
        {/each}
      </div>
    {/if}
  </div>
</section>

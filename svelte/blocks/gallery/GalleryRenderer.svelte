<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import type { ImageValue } from '../../../core/types/schema';
  import { resolveHeadingLevel } from '../headingLevel';
  import { t } from '../../i18n';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      lightbox?: boolean;
      images?: Array<ImageValue & { id?: string }>;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const closeHref = $derived(id ? `#${id}` : '#');
  const closeLabel = $derived(t('blocks.gallery.closeLightbox'));
  const triggerHref = (index: number): string => `#sb-lightbox-${id ?? 'gallery'}-${index}`;
  const lightboxLabel = (index: number, alt: string): string =>
    t('blocks.gallery.lightboxLabel', { index: index + 1, alt });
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
        {#each content.images as img, index (img.id ?? img.src)}
          <figure class="sb-gallery-figure">
            {#if content.lightbox}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={triggerHref(index)} class="sb-gallery-trigger">
                <img
                  src={img.src}
                  alt={img.alt}
                  width={img.width}
                  height={img.height}
                  loading="lazy"
                  decoding="async"
                  class="sb-gallery-img"
                />
              </a>
            {:else}
              <img
                src={img.src}
                alt={img.alt}
                width={img.width}
                height={img.height}
                loading="lazy"
                decoding="async"
                class="sb-gallery-img"
              />
            {/if}
          </figure>
        {/each}
      </div>

      {#if content.lightbox}
        {#each content.images as img, index (img.id ?? img.src)}
          <div
            class="sb-gallery-lightbox"
            id={`sb-lightbox-${id ?? 'gallery'}-${index}`}
            role="dialog"
            aria-label={lightboxLabel(index, img.alt)}
          >
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a href={closeHref} class="sb-gallery-backdrop" tabindex="-1" aria-hidden="true"></a>
            <figure class="sb-gallery-lightbox-content">
              <img
                src={img.src}
                alt={img.alt}
                width={img.width}
                height={img.height}
                loading="lazy"
                decoding="async"
                class="sb-gallery-lightbox-img"
              />
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={closeHref} class="sb-gallery-close" aria-label={closeLabel}>×</a>
              <figcaption class="sb-gallery-lightbox-caption">{img.alt}</figcaption>
            </figure>
          </div>
        {/each}
      {/if}
    {/if}
  </div>
</section>

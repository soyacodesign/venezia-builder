<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';
  import { t } from '../../i18n';

  interface Slide {
    id?: string;
    title?: string;
    text?: string;
    imageUrl?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: Slide[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const items = $derived(content.items ?? []);
</script>

<section {id} class={`sb-carousel ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-carousel-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-carousel-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-carousel-subtitle sb-type-body">{content.subtitle}</p>
    {/if}
    {#if items.length > 0}
      <!-- A scrollable region must be keyboard-focusable so keyboard users can
           pan it with arrow keys (WCAG 2.1.1). -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="sb-carousel-track"
        role="region"
        aria-label={content.title || t('blocks.carousel.region')}
        tabindex="0"
      >
        {#each items as item (item.id ?? item.title)}
          <article class="sb-carousel-slide">
            {#if item.imageUrl && item.imageAlt && item.imageWidth && item.imageHeight}
              <img
                src={item.imageUrl}
                alt={item.imageAlt}
                width={item.imageWidth}
                height={item.imageHeight}
                loading="lazy"
                decoding="async"
                class="sb-carousel-img"
              />
            {/if}
            {#if item.title}
              <h3 class="sb-carousel-slide-title sb-type-h3">{item.title}</h3>
            {/if}
            {#if item.text}
              <p class="sb-carousel-slide-text sb-type-body">{item.text}</p>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  </div>
</section>

<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps, ImageValue } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      image?: ImageValue | null;
      title?: string;
      headingLevel?: number;
      text?: string;
      linkText?: string;
      linkUrl?: string;
      align?: 'left' | 'center';
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const align = $derived(content.align === 'center' ? 'center' : 'left');
</script>

<section
  {id}
  class={`sb-image_box sb-image_box--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-image_box-container">
    <article class="sb-image_box-card">
      {#if content.image?.src}
        <figure class="sb-image_box-figure">
          <img
            src={content.image.src}
            alt={content.image.alt}
            width={content.image.width}
            height={content.image.height}
            loading="lazy"
            decoding="async"
            class="sb-image_box-img"
          />
        </figure>
      {/if}
      {#if content.title}
        <svelte:element this={`h${level}`} class={`sb-image_box-title sb-type-h${level}`}
          >{content.title}</svelte:element
        >
      {/if}
      {#if content.text}
        <p class="sb-image_box-text sb-type-body">{content.text}</p>
      {/if}
      {#if content.linkText && content.linkUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.linkUrl} class="sb-image_box-link sb-type-button">{content.linkText}</a>
      {/if}
    </article>
  </div>
</section>

<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      ctaText?: string;
      ctaUrl?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 1));
</script>

<section {id} class={`sb-hero ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-hero-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-hero-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-hero-subtitle sb-type-body">{content.subtitle}</p>
    {/if}
    {#if content.ctaText && content.ctaUrl}
      <div class="sb-hero-actions">
        <!-- href es una URL de contenido estático, no una ruta de SvelteKit; resolve() no aplica -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.ctaUrl} class="sb-hero-cta sb-type-button">
          {content.ctaText}
        </a>
      </div>
    {/if}
  </div>
</section>

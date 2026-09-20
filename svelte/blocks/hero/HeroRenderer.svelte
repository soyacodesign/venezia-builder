<script lang="ts">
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

<section
  id={id}
  class={`sb-hero ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-hero-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-hero-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-hero-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-hero-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-hero-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-hero-title">{content.title}</h5>
      {:else}
        <h6 class="sb-hero-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-hero-subtitle">{content.subtitle}</p>
    {/if}
    {#if content.ctaText && content.ctaUrl}
      <div class="sb-hero-actions">
        <!-- href es una URL de contenido estático, no una ruta de SvelteKit; resolve() no aplica -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.ctaUrl} class="sb-hero-cta">
          {content.ctaText}
        </a>
      </div>
    {/if}
  </div>
</section>

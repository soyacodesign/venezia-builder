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
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-cta ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-cta-container">
    <div class="sb-cta-card">
      {#if content.title}
        <svelte:element this={`h${level}`} class={`sb-cta-title sb-type-h${level}`}
          >{content.title}</svelte:element
        >
      {/if}
      {#if content.subtitle}
        <p class="sb-cta-subtitle sb-type-body">{content.subtitle}</p>
      {/if}
      {#if content.ctaText && content.ctaUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.ctaUrl} class="sb-cta-link sb-type-button">{content.ctaText}</a>
      {/if}
    </div>
  </div>
</section>

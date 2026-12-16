<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      text?: string;
      headingLevel?: number;
      link?: string;
      align?: 'left' | 'center' | 'right';
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const align = $derived(content.align ?? 'left');
</script>

<section
  {id}
  class={`sb-heading sb-heading--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-heading-container">
    {#if content.text}
      {#if content.link}
        <!-- href es una URL de contenido estático, no una ruta de SvelteKit -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.link} class="sb-heading-link">
          <svelte:element this={`h${level}`} class={`sb-heading-text sb-type-h${level}`}
            >{content.text}</svelte:element
          >
        </a>
      {:else}
        <svelte:element this={`h${level}`} class={`sb-heading-text sb-type-h${level}`}
          >{content.text}</svelte:element
        >
      {/if}
    {/if}
  </div>
</section>

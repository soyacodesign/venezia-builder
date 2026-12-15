<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface ColumnItem {
    id?: string;
    title?: string;
    text?: string;
    buttonText?: string;
    buttonUrl?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: ColumnItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const itemLevel = $derived(level >= 6 ? 6 : level + 1);
  const items = $derived(content.items ?? []);
</script>

<section {id} class={`sb-columns ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-columns-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-columns-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-columns-subtitle sb-type-body">{content.subtitle}</p>
    {/if}
    {#if items.length > 0}
      <div class="sb-columns-grid">
        {#each items as item (item.id ?? item.title)}
          <article class="sb-columns-item">
            {#if item.title}
              <svelte:element
                this={`h${itemLevel}`}
                class={`sb-columns-item-title sb-type-h${itemLevel}`}
              >
                {item.title}
              </svelte:element>
            {/if}
            {#if item.text}
              <p class="sb-columns-item-text sb-type-body">{item.text}</p>
            {/if}
            {#if item.buttonText && item.buttonUrl}
              <!-- href es una URL de contenido estático, no una ruta de SvelteKit -->
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={item.buttonUrl} class="sb-columns-item-link sb-type-button"
                >{item.buttonText}</a
              >
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  </div>
</section>

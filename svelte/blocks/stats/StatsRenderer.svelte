<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface StatItem {
    id?: string;
    value?: string;
    label?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: StatItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const items = $derived(content.items ?? []);
</script>

<section {id} class={`sb-stats ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-stats-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-stats-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-stats-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if items.length > 0}
      <dl class="sb-stats-grid">
        {#each items as item (item.id ?? item.label)}
          <div class="sb-stats-item">
            {#if item.value}
              <dt class="sb-stats-value sb-type-h2">{item.value}</dt>
            {/if}
            {#if item.label}
              <dd class="sb-stats-label sb-type-body">{item.label}</dd>
            {/if}
          </div>
        {/each}
      </dl>
    {/if}
  </div>
</section>

<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      address?: string;
      linkText?: string;
      linkUrl?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-map ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-map-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-map-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    <div class="sb-map-card">
      {#if content.address}
        <address class="sb-map-address sb-type-body">{content.address}</address>
      {/if}
      {#if content.linkText && content.linkUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.linkUrl} class="sb-map-link sb-type-button">{content.linkText}</a>
      {/if}
    </div>
  </div>
</section>

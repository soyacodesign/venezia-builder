<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: {
      label?: string;
      url?: string;
      variant?: 'primary' | 'secondary';
      align?: 'left' | 'center' | 'right';
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const variant = $derived(content.variant ?? 'primary');
  const align = $derived(content.align ?? 'left');
</script>

<section
  {id}
  class={`sb-button sb-button--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-button-container">
    {#if content.label && content.url}
      <!-- href es una URL de contenido estático, no una ruta de SvelteKit -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={content.url} class={`sb-button-link sb-button-link--${variant} sb-type-button`}>
        {content.label}
      </a>
    {/if}
  </div>
</section>

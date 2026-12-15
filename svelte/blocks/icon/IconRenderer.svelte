<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { iconMap } from '../iconMap';

  interface Props {
    id?: string;
    content: {
      icon?: string;
      size?: 'sm' | 'md' | 'lg';
      align?: 'left' | 'center' | 'right';
      linkLabel?: string;
      linkUrl?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const size = $derived(content.size ?? 'md');
  const align = $derived(content.align ?? 'center');
  const iconSize = $derived(size === 'sm' ? 20 : size === 'lg' ? 40 : 28);
  const CurrentIcon = $derived(content.icon ? iconMap[content.icon] : undefined);
</script>

<section
  {id}
  class={`sb-icon sb-icon--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-icon-container">
    {#if CurrentIcon}
      {#if content.linkUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.linkUrl} class="sb-icon-link" aria-label={content.linkLabel || 'Icon'}>
          <CurrentIcon size={iconSize} />
        </a>
      {:else}
        <span class="sb-icon-symbol" aria-hidden="true">
          <CurrentIcon size={iconSize} />
        </span>
      {/if}
    {/if}
  </div>
</section>

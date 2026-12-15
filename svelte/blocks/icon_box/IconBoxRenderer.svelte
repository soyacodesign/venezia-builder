<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';
  import { iconMap } from '../iconMap';

  interface Props {
    id?: string;
    content: {
      icon?: string;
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
  const align = $derived(content.align ?? 'left');
  const CurrentIcon = $derived(iconMap[content.icon ?? ''] ?? null);
</script>

<section
  {id}
  class={`sb-icon_box sb-icon_box--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-icon_box-container">
    <article class="sb-icon_box-card">
      {#if CurrentIcon}
        <div class="sb-icon_box-icon" aria-hidden="true">
          <CurrentIcon size={32} />
        </div>
      {/if}
      {#if content.title}
        <svelte:element this={`h${level}`} class={`sb-icon_box-title sb-type-h${level}`}
          >{content.title}</svelte:element
        >
      {/if}
      {#if content.text}
        <p class="sb-icon_box-text sb-type-body">{content.text}</p>
      {/if}
      {#if content.linkText && content.linkUrl}
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={content.linkUrl} class="sb-icon_box-link sb-type-button">{content.linkText}</a>
      {/if}
    </article>
  </div>
</section>

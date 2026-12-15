<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';
  import { iconMap } from '../iconMap';

  interface IconListItem {
    id?: string;
    icon?: string;
    text?: string;
    url?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: IconListItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-icon_list ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-icon_list-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-icon_list-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-icon_list-subtitle sb-type-body">{content.subtitle}</p>
    {/if}
    {#if content.items && content.items.length > 0}
      <ul class="sb-icon_list-list">
        {#each content.items as item, index (item.id ?? index)}
          {@const Icon = item.icon ? iconMap[item.icon] : undefined}
          <li class="sb-icon_list-item">
            {#if Icon}
              <span class="sb-icon_list-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
            {/if}
            {#if item.url}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={item.url} class="sb-icon_list-link sb-type-body">{item.text}</a>
            {:else}
              <span class="sb-icon_list-text sb-type-body">{item.text}</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

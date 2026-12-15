<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { iconMap } from '../iconMap';

  interface SocialItem {
    id?: string;
    label?: string;
    icon?: string;
    url?: string;
  }

  interface Props {
    id?: string;
    content: {
      align?: 'left' | 'center' | 'right';
      items?: SocialItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const align = $derived(content.align ?? 'center');
</script>

<section
  {id}
  class={`sb-social_icons sb-social_icons--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-social_icons-container">
    {#if content.items && content.items.length > 0}
      <ul class="sb-social_icons-list">
        {#each content.items as item, index (item.id ?? index)}
          {@const Icon = item.icon ? iconMap[item.icon] : undefined}
          <li class="sb-social_icons-item">
            {#if item.url}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={item.url} class="sb-social_icons-link">
                {#if Icon}
                  <span class="sb-social_icons-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                {/if}
                <span class="sb-social_icons-label sb-type-button">{item.label}</span>
              </a>
            {:else}
              <span class="sb-social_icons-text">
                {#if Icon}
                  <span class="sb-social_icons-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                {/if}
                <span class="sb-social_icons-label sb-type-button">{item.label}</span>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

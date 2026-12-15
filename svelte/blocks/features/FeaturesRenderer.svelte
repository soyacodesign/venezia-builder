<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';
  import * as icons from '@lucide/svelte';
  import type { Component } from 'svelte';

  interface FeatureItem {
    id?: string;
    title: string;
    description: string;
    icon?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: FeatureItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));

  const iconMap: Record<string, Component> = {
    layout: icons.Layout as unknown as Component,
    check: icons.Check as unknown as Component,
    star: icons.Star as unknown as Component,
    phone: icons.Phone as unknown as Component,
    mail: icons.Mail as unknown as Component,
    'map-pin': icons.MapPin as unknown as Component,
    heart: icons.Heart as unknown as Component,
    user: icons.User as unknown as Component,
    arrowRight: icons.ArrowRight as unknown as Component,
  };
</script>

<section {id} class={`sb-features ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-features-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-features-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-features-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-features-grid">
        {#each content.items as item (item.id ?? item.title)}
          <article class="sb-features-card">
            {#if item.icon && iconMap[item.icon]}
              {@const IconComp = iconMap[item.icon]}
              <div class="sb-features-icon-wrap" aria-hidden="true">
                <IconComp size={24} />
              </div>
            {/if}
            <h3 class="sb-features-card-title sb-type-h3">{item.title}</h3>
            <p class="sb-features-card-desc sb-type-body">{item.description}</p>
          </article>
        {/each}
      </div>
    {/if}
  </div>
</section>

<script lang="ts">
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
    arrowRight: icons.ArrowRight as unknown as Component
  };
</script>

<section
  id={id}
  class={`sb-features ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-features-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-features-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-features-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-features-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-features-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-features-title">{content.title}</h5>
      {:else}
        <h6 class="sb-features-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-features-subtitle">{content.subtitle}</p>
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
            <h3 class="sb-features-card-title">{item.title}</h3>
            <p class="sb-features-card-desc">{item.description}</p>
          </article>
        {/each}
      </div>
    {/if}
  </div>
</section>

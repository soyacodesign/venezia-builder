<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface PlanItem {
    id?: string;
    name: string;
    price: string;
    period?: string;
    features?: string[] | string;
    ctaText?: string;
    ctaUrl?: string;
    highlighted?: boolean;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: PlanItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));

  function parseFeatures(features: string[] | string | undefined): string[] {
    if (!features) return [];
    if (Array.isArray(features)) return features;
    return features
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);
  }
</script>

<section {id} class={`sb-plans ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}>
  <div class="sb-plans-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-plans-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-plans-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-plans-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-plans-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-plans-title">{content.title}</h5>
      {:else}
        <h6 class="sb-plans-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-plans-subtitle">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <ul class="sb-plans-grid">
        {#each content.items as item (item.id ?? item.name)}
          <li class={`sb-plans-card ${item.highlighted ? 'sb-plans-card-highlighted' : ''}`.trim()}>
            <div class="sb-plans-card-header">
              <h3 class="sb-plans-plan-name">{item.name}</h3>
              <div class="sb-plans-price-wrap">
                <span class="sb-plans-price">{item.price}</span>
                {#if item.period}
                  <span class="sb-plans-period">{item.period}</span>
                {/if}
              </div>
            </div>

            {#if parseFeatures(item.features).length > 0}
              <ul class="sb-plans-features">
                {#each parseFeatures(item.features) as feature (feature)}
                  <li class="sb-plans-feature-item">
                    <span>✓</span>
                    <span>{feature}</span>
                  </li>
                {/each}
              </ul>
            {/if}

            {#if item.ctaText && item.ctaUrl}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
              <a href={item.ctaUrl} class="sb-plans-cta">
                {item.ctaText}
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

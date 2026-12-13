<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface OpeningHour {
    id?: string;
    days?: string[] | string;
    opens: string;
    closes: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      name?: string;
      address?: string;
      phone?: string;
      email?: string;
      hours?: OpeningHour[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));

  function formatDays(days: string[] | string | undefined): string {
    if (!days) return '';
    if (Array.isArray(days)) return days.join(', ');
    return days;
  }
</script>

<section
  {id}
  class={`sb-contact_info ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-contact_info-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-contact_info-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-contact_info-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-contact_info-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-contact_info-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-contact_info-title">{content.title}</h5>
      {:else}
        <h6 class="sb-contact_info-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-contact_info-subtitle">{content.subtitle}</p>
    {/if}

    <div class="sb-contact_info-grid">
      <div class="sb-contact_info-card">
        {#if content.name}
          <h3 class="sb-contact_info-name">{content.name}</h3>
        {/if}
        {#if content.address}
          <div class="sb-contact_info-item">
            <span>📍</span>
            <address class="sb-contact_info-address">{content.address}</address>
          </div>
        {/if}
        {#if content.phone}
          <p class="sb-contact_info-item">
            <span>📞</span>
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a href={`tel:${content.phone.replace(/[^0-9+]/g, '')}`} class="sb-contact_info-link">
              {content.phone}
            </a>
          </p>
        {/if}
        {#if content.email}
          <p class="sb-contact_info-item">
            <span>✉️</span>
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a href={`mailto:${content.email}`} class="sb-contact_info-link">
              {content.email}
            </a>
          </p>
        {/if}
      </div>

      {#if content.hours && content.hours.length > 0}
        <div class="sb-contact_info-card">
          <h3 class="sb-contact_info-name">Opening Hours</h3>
          {#each content.hours as hour (hour.id ?? `${hour.opens}-${hour.closes}`)}
            <div class="sb-contact_info-hours">
              <strong>{formatDays(hour.days)}:</strong>
              {hour.opens} - {hour.closes}
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</section>

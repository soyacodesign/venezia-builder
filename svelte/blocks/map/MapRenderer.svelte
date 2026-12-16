<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      source?: 'link' | 'openstreetmap';
      latitude?: string;
      longitude?: string;
      zoom?: number;
      address?: string;
      linkText?: string;
      linkUrl?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const useEmbed = $derived(content.source === 'openstreetmap');
  const embedSrc = $derived.by(() => {
    if (!useEmbed) return null;
    if (
      typeof content.latitude !== 'string' ||
      !/^-?\d{1,3}(?:\.\d{1,6})?$/.test(content.latitude.trim()) ||
      typeof content.longitude !== 'string' ||
      !/^-?\d{1,3}(?:\.\d{1,6})?$/.test(content.longitude.trim())
    ) {
      return null;
    }
    const latitude = Number(content.latitude);
    const longitude = Number(content.longitude);
    const zoom = content.zoom ?? 15;
    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      !Number.isInteger(zoom) ||
      zoom < 1 ||
      zoom > 19
    ) {
      return null;
    }
    const halfSpan = 360 / 2 ** zoom / 2;
    const minLongitude = longitude - halfSpan < -180 ? -180 : longitude - halfSpan;
    const maxLongitude = longitude + halfSpan > 180 ? 180 : longitude + halfSpan;
    const minLatitude = latitude - halfSpan < -90 ? -90 : latitude - halfSpan;
    const maxLatitude = latitude + halfSpan > 90 ? 90 : latitude + halfSpan;
    const fixed = (value: number): string => value.toFixed(5);
    return `https://www.openstreetmap.org/export/embed.html?bbox=${fixed(minLongitude)}%2C${fixed(minLatitude)}%2C${fixed(maxLongitude)}%2C${fixed(maxLatitude)}&layer=mapnik&marker=${fixed(latitude)}%2C${fixed(longitude)}`;
  });
</script>

<section {id} class={`sb-map ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-map-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-map-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if useEmbed && embedSrc}
      <div class="sb-map-embed">
        <iframe
          class="sb-map-frame"
          src={embedSrc}
          title={content.title || 'Map'}
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
        ></iframe>
      </div>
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

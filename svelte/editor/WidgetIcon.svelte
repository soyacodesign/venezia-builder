<script lang="ts">
  import type { Component } from 'svelte';
  import { FallbackWidgetIcon, widgetIcons } from './widgetCatalog';

  interface Props {
    type: string;
    icon?: string;
    size?: number;
  }

  let { type, icon = '', size = 18 }: Props = $props();

  const BLUEPRINT_TYPES = new Set([
    'container',
    'heading',
    'text',
    'button',
    'image',
    'divider',
    'spacer',
    'icon_box',
    'icon',
    'icon_list',
    'image_box',
    'social_icons',
    'star_rating',
    'alert',
    'progress',
    'cta',
    'navbar',
    'hero',
    'features',
    'columns',
    'faq',
    'tabs',
    'toggle',
    'testimonials',
    'plans',
    'schedules',
    'contact_info',
    'stats',
    'team',
    'gallery',
    'carousel',
    'video',
    'audio',
    'map',
    'lead_form',
  ]);

  const isBlueprint = $derived(BLUEPRINT_TYPES.has(type));
  const LucideIcon = $derived((widgetIcons[icon] ?? FallbackWidgetIcon) as Component);
</script>

{#if isBlueprint}
  <svg
    class="vz-widget-icon"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    {#if type === 'container'}
      <path d="M3 8V5a2 2 0 0 1 2-2h3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
      <rect class="acc" x="9.5" y="9.5" width="5" height="5" rx="0.75" />
    {:else if type === 'heading'}
      <path d="M7 4.5v15M17 4.5v15" />
      <path class="acc-stroke" d="M7 12h10" />
    {:else if type === 'text'}
      <path class="acc-stroke" d="M4 7h16" />
      <path d="M4 12h12M4 17h16" />
      <path d="M4 21h8" />
    {:else if type === 'button'}
      <rect x="3" y="7" width="18" height="10" rx="3" />
      <path class="acc-stroke" d="M8.5 12h6m-2.5-2.5L14.5 12l-2.5 2.5" />
    {:else if type === 'image'}
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle class="acc" cx="16" cy="8.5" r="1.6" />
      <path d="M3.5 17.5 8.5 11l3.5 4 2.5-2.8 6 5.3" />
    {:else if type === 'divider'}
      <path d="M3 12h7M14 12h7" />
      <rect class="acc" x="10" y="10.5" width="4" height="3" rx="1" />
    {:else if type === 'spacer'}
      <path d="M6 4h12M6 20h12" />
      <path d="M12 7v10m-2.5-2.5L12 17l2.5-2.5M9.5 9.5 12 7l2.5 2.5" />
      <rect class="acc" x="10.5" y="10.75" width="3" height="2.5" rx="0.75" />
    {:else if type === 'icon_box'}
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect class="acc" x="6.5" y="6.5" width="5" height="5" rx="1" />
      <path d="M6.5 15.5h11M6.5 18.5h7.5" />
    {:else if type === 'icon'}
      <path d="M12 3 19.5 7.3v9.4L12 21l-7.5-4.3V7.3Z" />
      <path class="acc" d="M12 6.8l1.5 3.7 3.7 1.5-3.7 1.5L12 17.2l-1.5-3.7L6.8 12l3.7-1.5Z" />
    {:else if type === 'icon_list'}
      <rect class="acc" x="4" y="6" width="2.5" height="2.5" rx="0.5" />
      <rect class="acc" x="4" y="11" width="2.5" height="2.5" rx="0.5" />
      <rect class="acc" x="4" y="16" width="2.5" height="2.5" rx="0.5" />
      <path d="M9 7.25h11M9 12.25h8M9 17.25h10" />
    {:else if type === 'image_box'}
      <rect x="3" y="3" width="18" height="11" rx="2" />
      <circle class="acc" cx="16" cy="6.5" r="1.4" />
      <path d="M3.5 13.5 7.5 9l3 3 2-2 3.5 3.5" />
      <path d="M4 17.5h12M4 20.5h8" />
    {:else if type === 'social_icons'}
      <rect class="acc" x="9" y="3" width="6" height="6" rx="1.5" />
      <rect x="3" y="15" width="6" height="6" rx="1.5" />
      <rect x="15" y="15" width="6" height="6" rx="1.5" />
      <path d="M9.5 9 6.5 15M14.5 9l3 6" />
    {:else if type === 'star_rating'}
      <path
        class="acc"
        d="M5.5 8.6 6.35 10.83 8.73 10.95 6.88 12.45 7.5 14.75 5.5 13.45 3.5 14.75 4.12 12.45 2.27 10.95 4.65 10.83Z"
      />
      <path
        class="acc"
        d="M12 8.6 12.85 10.83 15.23 10.95 13.38 12.45 14 14.75 12 13.45 10 14.75 10.62 12.45 8.77 10.95 11.15 10.83Z"
      />
      <path
        d="M18.5 8.6 19.35 10.83 21.73 10.95 19.88 12.45 20.5 14.75 18.5 13.45 16.5 14.75 17.12 12.45 15.27 10.95 17.65 10.83Z"
      />
    {:else if type === 'alert'}
      <path d="M12 3.5 21 19.5H3Z" />
      <path class="acc-stroke" d="M12 8.5v5" />
      <circle class="acc" cx="12" cy="16.5" r="1" />
    {:else if type === 'progress'}
      <rect x="3" y="8.5" width="18" height="7" rx="3.5" />
      <rect class="acc" x="5" y="10.5" width="7" height="3" rx="1.5" />
    {:else if type === 'cta'}
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M6.5 9.5h4.5M6.5 12.5h3.5M6.5 15.5h5" />
      <path class="acc-stroke" d="M13.5 12h5m-2.5-2.5L18.5 12l-2.5 2.5" />
    {:else if type === 'navbar'}
      <rect x="3" y="4" width="18" height="6" rx="1.5" />
      <rect class="acc" x="5" y="5.75" width="3" height="2.5" rx="0.75" />
      <path d="M14 7.25h1.5M17 7.25h1.5" />
    {:else if type === 'hero'}
      <rect x="2.5" y="3.5" width="19" height="17" rx="2" />
      <rect class="acc" x="5.5" y="6" width="13" height="5.5" rx="1" />
      <path d="M6.5 14.5h8M6.5 17.5h4.5" />
    {:else if type === 'features'}
      <rect class="acc" x="3.5" y="4.5" width="5" height="5" rx="1" />
      <path d="M11 6.25h9M11 8.75h6" />
      <rect x="3.5" y="13.5" width="5" height="5" rx="1" />
      <path d="M11 15.25h8M11 17.75h5" />
    {:else if type === 'columns'}
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M12 4v16" />
      <rect class="acc" x="5.5" y="6.5" width="4" height="11" rx="1" />
    {:else if type === 'faq'}
      <path
        d="M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v8A2.5 2.5 0 0 1 18.5 17H10l-4 3.5V17H5.5A2.5 2.5 0 0 1 3 14.5Z"
      />
      <path class="acc-stroke" d="M9.5 8.7a2.6 2.6 0 1 1 4.1 2.1c-.9.7-1.6 1.2-1.6 2.4" />
      <circle class="acc" cx="12" cy="15.1" r="0.9" />
    {:else if type === 'tabs'}
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 8.5h12" />
      <rect class="acc" x="4.5" y="5.5" width="5" height="3" rx="0.75" />
      <path d="M6.5 12.5h11M6.5 16h6.5" />
    {:else if type === 'toggle'}
      <rect x="3" y="7" width="18" height="10" rx="5" />
      <circle class="acc" cx="16" cy="12" r="3" />
    {:else if type === 'testimonials'}
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path
        class="acc"
        d="M7 14.8c0-2.9 1.4-4.8 3.8-5.8v1.9c-1.1.5-1.8 1.3-2 2.4h2v3.5H7Zm6.2 0c0-2.9 1.4-4.8 3.8-5.8v1.9c-1.1.5-1.8 1.3-2 2.4h2v3.5h-3.8Z"
      />
    {:else if type === 'plans'}
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle class="acc" cx="12" cy="8.5" r="2.5" />
      <path d="M8.5 13.5h7M8.5 16.5h4.5" />
    {:else if type === 'schedules'}
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M3 9.5h18" />
      <rect class="acc" x="6" y="12" width="3" height="3" rx="0.5" />
      <path d="M12.5 13.5h4M12.5 17h4" />
    {:else if type === 'contact_info'}
      <path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle class="acc" cx="12" cy="10.5" r="2.2" />
    {:else if type === 'stats'}
      <rect x="3.5" y="14" width="4" height="6" rx="1" />
      <rect x="10" y="10" width="4" height="10" rx="1" />
      <rect class="acc" x="16.5" y="5" width="4" height="15" rx="1" />
    {:else if type === 'team'}
      <circle class="acc" cx="9" cy="8" r="2.6" />
      <path d="M3.5 19.5c0-3 2.4-5.5 5.5-5.5s5.5 2.5 5.5 5.5" />
      <circle cx="16.5" cy="8" r="2.2" />
      <path d="M15.5 14.4c2.9 0 5 2.1 5 4.8" />
    {:else if type === 'gallery'}
      <rect class="acc" x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.5" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.5" />
    {:else if type === 'carousel'}
      <rect x="2.5" y="6" width="5" height="10" rx="1.5" />
      <rect class="acc" x="8.5" y="4" width="7" height="14" rx="1.5" />
      <rect x="16.5" y="6" width="5" height="10" rx="1.5" />
      <circle cx="8.25" cy="20.5" r="0.8" fill="currentColor" stroke="none" />
      <circle class="acc" cx="12" cy="20.5" r="1" />
      <circle cx="15.75" cy="20.5" r="0.8" fill="currentColor" stroke="none" />
    {:else if type === 'video'}
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path
        class="acc"
        d="M9.5 8.7v6.6a.6.6 0 0 0 .9.5l5.3-3.3a.6.6 0 0 0 0-1l-5.3-3.3a.6.6 0 0 0-.9.5Z"
      />
    {:else if type === 'audio'}
      <path d="M4 9v6M8 6v12M16 7v10M20 9.5v5" />
      <path class="acc-stroke" d="M12 3.5v17" />
    {:else if type === 'map'}
      <path d="M3 6.5 9 4.5l6 2 6-2v13l-6 2-6-2-6 2Z" />
      <path d="M9 4.5v13M15 6.5v13" />
      <circle class="acc" cx="12" cy="11" r="1.8" />
    {:else if type === 'lead_form'}
      <rect x="3" y="4.5" width="18" height="4" rx="1.5" />
      <rect x="3" y="10.5" width="18" height="4" rx="1.5" />
      <rect class="acc" x="3" y="16.5" width="9" height="3.5" rx="1.5" />
    {/if}
  </svg>
{:else}
  <LucideIcon {size} />
{/if}

<style>
  .vz-widget-icon {
    display: block;
    flex: 0 0 auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .vz-widget-icon .acc {
    fill: var(--vz-editor-icon-accent, var(--vz-editor-accent-fg));
    stroke: none;
  }

  .vz-widget-icon .acc-stroke {
    stroke: var(--vz-editor-icon-accent, var(--vz-editor-accent-fg));
  }
</style>

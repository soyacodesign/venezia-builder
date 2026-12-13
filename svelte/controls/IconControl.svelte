<script lang="ts">
  import * as icons from '@lucide/svelte';
  import type { Component } from 'svelte';
  import { t } from '../i18n';

  interface Props {
    label: string;
    value: string;
    onchange: (value: string) => void;
  }

  const { label, value, onchange }: Props = $props();
  const uid = $props.id();
  const selectId = `icon-select-${uid}`;

  // Static lookup map for common icons to ensure safe rendering without dynamic evaluation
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

  const availableIcons = Object.keys(iconMap);

  function handleChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    onchange(target.value);
  }

  const CurrentIcon = $derived(iconMap[value] ?? null);
</script>

<div class="icon-control">
  <label for={selectId} class="icon-control__label">{label}</label>
  <div class="icon-control__input-group">
    <select id={selectId} class="icon-control__select" {value} onchange={handleChange}>
      <option value="">{t('icon.none')}</option>
      {#each availableIcons as iconKey (iconKey)}
        <option value={iconKey}>{iconKey}</option>
      {/each}
    </select>
    <div class="icon-control__preview" data-testid="icon-preview">
      {#if CurrentIcon}
        <CurrentIcon size={18} />
      {:else}
        <span class="icon-control__empty">—</span>
      {/if}
    </div>
  </div>
</div>

<style>
  .icon-control {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .icon-control__label {
    font-size: 0.8125rem;
    font-weight: 500;
    color: #374151;
  }

  .icon-control__input-group {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .icon-control__select {
    flex: 1;
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
    border: 1px solid #d1d5db;
    border-radius: 0.25rem;
    background: #fff;
    color: #111827;
  }

  .icon-control__preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: 1px solid #e5e7eb;
    border-radius: 0.25rem;
    background: #f9fafb;
    color: #374151;
  }

  .icon-control__empty {
    color: #9ca3af;
    font-size: 0.75rem;
  }
</style>

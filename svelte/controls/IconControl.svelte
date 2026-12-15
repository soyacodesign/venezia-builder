<script lang="ts">
  import { t } from '../i18n';
  import { iconMap } from '../blocks/iconMap';

  interface Props {
    label: string;
    value: string;
    onchange: (value: string) => void;
  }

  const { label, value, onchange }: Props = $props();
  const uid = $props.id();
  const selectId = `icon-select-${uid}`;

  // Static lookup map for common icons to ensure safe rendering without dynamic evaluation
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
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .icon-control__input-group {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .icon-control__select {
    flex: 1;
    min-height: 32px;
    padding: 0.25rem 0.5rem;
    font-size: 0.8125rem;
    border: 1px solid #d1d5db;
    border-radius: 0.25rem;
    background: #fff;
    color: #111827;
  }

  .icon-control__preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid #e5e7eb;
    border-radius: 0.25rem;
    background: #f9fafb;
    color: #374151;
  }

  .icon-control__empty {
    color: #9ca3af;
    font-size: 0.75rem;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .icon-control__label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: #374151;
    }

    .icon-control__input-group {
      gap: 0.5rem;
    }

    .icon-control__select {
      min-height: 44px;
      padding: 0.375rem 0.5rem;
      font-size: 0.875rem;
    }

    .icon-control__preview {
      width: 44px;
      height: 44px;
    }
  }
</style>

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
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .icon-control__input-group {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .icon-control__select {
    flex: 1;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.5rem;
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    color-scheme: dark;
  }

  .icon-control__select:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .icon-control__select:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .icon-control__preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--vz-editor-control-height);
    height: var(--vz-editor-control-height);
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-secondary);
  }

  .icon-control__empty {
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .icon-control__label {
      font-size: var(--vz-editor-font-size-sm);
      font-weight: 500;
      color: var(--vz-editor-text-secondary);
    }

    .icon-control__input-group {
      gap: 0.5rem;
    }

    .icon-control__select {
      min-height: 44px;
      padding: 0 0.5rem;
      font-size: var(--vz-editor-font-size-md);
    }

    .icon-control__preview {
      width: 44px;
      height: 44px;
    }
  }
</style>

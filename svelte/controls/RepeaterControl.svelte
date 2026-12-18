<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '../i18n';

  export interface RepeaterItem {
    id: string;
    [key: string]: unknown;
  }

  interface Props {
    label: string;
    items: RepeaterItem[];
    onchange: (items: RepeaterItem[]) => void;
    newItemFactory: () => RepeaterItem;
    itemSnippet?: Snippet<[RepeaterItem, number]>;
  }

  const { label, items, onchange, newItemFactory, itemSnippet }: Props = $props();

  function handleAdd() {
    const newItem = newItemFactory();
    onchange([...items, newItem]);
  }

  function handleRemove(index: number) {
    const updated = items.filter((_, i) => i !== index);
    onchange(updated);
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const current = items[index];
    const target = items[targetIndex];
    if (!current || !target) return;
    const updated = [...items];
    updated[index] = target;
    updated[targetIndex] = current;
    onchange(updated);
  }
</script>

<div class="repeater-control">
  <div class="repeater-control__header">
    <span class="repeater-control__label">{label}</span>
    <button
      type="button"
      class="repeater-control__btn-add"
      onclick={handleAdd}
      aria-label={t('repeater.add')}
    >
      {t('repeater.addShort')}
    </button>
  </div>

  <div class="repeater-control__list">
    {#if items.length === 0}
      <p class="repeater-control__empty">{t('repeater.empty')}</p>
    {:else}
      {#each items as item, index (item.id)}
        <div class="repeater-control__item" data-testid="repeater-item">
          <div class="repeater-control__item-header">
            <span class="repeater-control__item-title"
              >{t('repeater.item', { index: index + 1 })}</span
            >
            <div class="repeater-control__item-actions">
              <button
                type="button"
                class="repeater-control__btn-action"
                disabled={index === 0}
                onclick={() => handleMove(index, -1)}
                aria-label={t('repeater.moveUp', { index: index + 1 })}
              >
                ↑
              </button>
              <button
                type="button"
                class="repeater-control__btn-action"
                disabled={index === items.length - 1}
                onclick={() => handleMove(index, 1)}
                aria-label={t('repeater.moveDown', { index: index + 1 })}
              >
                ↓
              </button>
              <button
                type="button"
                class="repeater-control__btn-action repeater-control__btn-action--danger"
                onclick={() => handleRemove(index)}
                aria-label={t('repeater.remove', { index: index + 1 })}
              >
                ✕
              </button>
            </div>
          </div>
          {#if itemSnippet}
            <div class="repeater-control__item-content">
              {@render itemSnippet(item, index)}
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>

<style>
  .repeater-control {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .repeater-control__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .repeater-control__label {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .repeater-control__btn-add {
    min-height: var(--vz-editor-control-height);
    padding: 0 0.625rem;
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    cursor: pointer;
  }

  .repeater-control__btn-add:hover {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .repeater-control__empty {
    font-size: var(--vz-editor-font-size-sm);
    color: var(--vz-editor-text-tertiary);
    font-style: italic;
    margin: 0;
  }

  .repeater-control__list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .repeater-control__item {
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    padding: 0.375rem;
  }

  .repeater-control__item-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .repeater-control__item-title {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .repeater-control__item-actions {
    display: flex;
    gap: 0.25rem;
  }

  .repeater-control__btn-action {
    min-width: var(--vz-editor-control-height);
    min-height: var(--vz-editor-control-height);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    cursor: pointer;
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
  }

  .repeater-control__btn-action:hover:not(:disabled) {
    background: var(--vz-editor-bg-selected);
    border-color: var(--vz-editor-primary);
  }

  .repeater-control__btn-action:disabled {
    background: var(--vz-editor-bg-disabled);
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .repeater-control__btn-action--danger {
    color: var(--vz-editor-error-text);
  }

  .repeater-control__btn-action--danger:hover:not(:disabled) {
    background: var(--vz-editor-error-surface);
    border-color: var(--vz-editor-error);
  }

  .repeater-control__item-content {
    margin-top: 0.375rem;
    padding-top: 0.375rem;
    border-top: 1px dashed var(--vz-editor-divider);
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .repeater-control {
      gap: 0.5rem;
    }

    .repeater-control__label {
      font-size: var(--vz-editor-font-size-sm);
      font-weight: 500;
      color: var(--vz-editor-text-secondary);
    }

    .repeater-control__btn-add {
      min-height: 44px;
      padding: 0 0.75rem;
      font-size: var(--vz-editor-font-size-sm);
    }

    .repeater-control__item {
      padding: 0.5rem;
    }

    .repeater-control__item-title {
      font-size: var(--vz-editor-font-size-sm);
    }

    .repeater-control__btn-action {
      min-width: 44px;
      min-height: 44px;
      font-size: var(--vz-editor-font-size-md);
    }

    .repeater-control__item-content {
      margin-top: 0.5rem;
      padding-top: 0.5rem;
    }
  }
</style>

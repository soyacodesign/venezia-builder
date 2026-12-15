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
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .repeater-control__btn-add {
    min-height: 32px;
    padding: 0.25rem 0.625rem;
    font-size: 0.75rem;
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 0.25rem;
    cursor: pointer;
  }

  .repeater-control__btn-add:hover {
    background: #1d4ed8;
  }

  .repeater-control__empty {
    font-size: 0.8125rem;
    color: #9ca3af;
    font-style: italic;
    margin: 0;
  }

  .repeater-control__list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .repeater-control__item {
    border: 1px solid #e5e7eb;
    border-radius: 0.375rem;
    background: #f9fafb;
    padding: 0.375rem;
  }

  .repeater-control__item-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .repeater-control__item-title {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .repeater-control__item-actions {
    display: flex;
    gap: 0.25rem;
  }

  .repeater-control__btn-action {
    min-width: 32px;
    min-height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #d1d5db;
    border-radius: 0.25rem;
    background: #fff;
    color: #374151;
    cursor: pointer;
    font-size: 0.8125rem;
  }

  .repeater-control__btn-action:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .repeater-control__btn-action--danger {
    color: #dc2626;
  }

  .repeater-control__btn-action--danger:hover:not(:disabled) {
    background: #fee2e2;
  }

  .repeater-control__item-content {
    margin-top: 0.375rem;
    padding-top: 0.375rem;
    border-top: 1px dashed #e5e7eb;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .repeater-control {
      gap: 0.5rem;
    }

    .repeater-control__label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: #374151;
    }

    .repeater-control__btn-add {
      min-height: 44px;
      padding: 0.25rem 0.75rem;
      font-size: 0.8125rem;
    }

    .repeater-control__item {
      padding: 0.5rem;
    }

    .repeater-control__item-title {
      font-size: 0.8125rem;
    }

    .repeater-control__btn-action {
      min-width: 44px;
      min-height: 44px;
      font-size: 0.875rem;
    }

    .repeater-control__item-content {
      margin-top: 0.5rem;
      padding-top: 0.5rem;
    }
  }
</style>

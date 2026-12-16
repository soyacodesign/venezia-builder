<script lang="ts">
  import type { Block } from '../../core/types/block';
  import type { EditorStore } from '../stores/editorStore.svelte';
  import { flattenBlocks } from '../../core/page/flattenBlocks';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { ArrowDown, ArrowUp, Copy, Trash } from '@lucide/svelte';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import NavigatorNode from './NavigatorNode.svelte';

  interface Props {
    store: EditorStore;
    showHeader?: boolean;
  }

  let { store, showHeader = true }: Props = $props();

  let collapsed = $state<Record<string, boolean>>({});

  function toggle(id: string): void {
    collapsed = { ...collapsed, [id]: !collapsed[id] };
  }

  function findLocation(
    id: string,
    blocks: Block[] = store.blocks,
  ): { index: number; count: number } | null {
    const index = blocks.findIndex((block) => block.id === id);
    if (index >= 0) return { index, count: blocks.length };
    for (const block of blocks) {
      if (!block.children?.length) continue;
      const found = findLocation(id, block.children);
      if (found) return found;
    }
    return null;
  }

  const count = $derived(flattenBlocks(store.blocks).length);
  const selected = $derived(store.selectedBlock);
  const selectedLabel = $derived(
    selected ? translateBlockLabel(getBlockSchema(selected.type)?.label ?? selected.type) : '',
  );
  const location = $derived(selected ? findLocation(selected.id) : null);
  const canMoveUp = $derived(location !== null && location.index > 0);
  const canMoveDown = $derived(location !== null && location.index < location.count - 1);
</script>

<div class="navigator">
  {#if showHeader}
    <div class="navigator-header">
      <h3>{t('navigator.title')}</h3>
      <span class="navigator-count">{count}</span>
    </div>
  {/if}

  {#if store.blocks.length === 0}
    <p class="navigator-empty">{t('navigator.empty')}</p>
  {:else}
    <div class="navigator-tree-wrap">
      <ul class="navigator-tree" aria-label={t('navigator.tree')}>
        {#each store.blocks as block (block.id)}
          <NavigatorNode {block} depth={0} {store} {collapsed} ontoggle={toggle} />
        {/each}
      </ul>
    </div>
  {/if}

  {#if selected}
    <div class="navigator-actions" role="group" aria-label={t('navigator.actions')}>
      <span class="navigator-selected-label">{selectedLabel}</span>
      <div class="navigator-action-row">
        <button
          type="button"
          class="navigator-action"
          disabled={!canMoveUp}
          aria-label={t('editor.moveUpBlock', { type: selectedLabel })}
          title={t('editor.moveUpBlock', { type: selectedLabel })}
          onclick={() => store.moveBlockUp(selected.id)}
        >
          <ArrowUp size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          class="navigator-action"
          disabled={!canMoveDown}
          aria-label={t('editor.moveDownBlock', { type: selectedLabel })}
          title={t('editor.moveDownBlock', { type: selectedLabel })}
          onclick={() => store.moveBlockDown(selected.id)}
        >
          <ArrowDown size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          class="navigator-action"
          aria-label={t('editor.duplicateBlock', { type: selectedLabel })}
          title={t('editor.duplicateBlock', { type: selectedLabel })}
          onclick={() => store.duplicateBlock(selected.id)}
        >
          <Copy size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          class="navigator-action navigator-action--danger"
          aria-label={t('editor.deleteBlock', { type: selectedLabel })}
          title={t('editor.deleteBlock', { type: selectedLabel })}
          onclick={() => store.removeBlock(selected.id)}
        >
          <Trash size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .navigator {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background: #ffffff;
  }

  .navigator-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.75rem 0.75rem 0.5rem;
    flex-shrink: 0;
  }

  .navigator-header h3 {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
  }

  .navigator-count {
    min-width: 1.5rem;
    padding: 0.125rem 0.375rem;
    border-radius: 9999px;
    background: #f1f5f9;
    color: #475569;
    font-size: 0.6875rem;
    font-weight: 600;
    text-align: center;
  }

  .navigator-tree-wrap {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 0 0.375rem 0.5rem;
  }

  .navigator-tree {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .navigator-empty {
    margin: 0.75rem;
    padding: 1rem;
    border: 1px dashed #cbd5e1;
    border-radius: 0.375rem;
    color: #64748b;
    font-size: 0.8125rem;
    text-align: center;
  }

  .navigator-actions {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex-shrink: 0;
    padding: 0.5rem 0.75rem 0.75rem;
    border-top: 1px solid #e2e8f0;
    background: #f8fafc;
  }

  .navigator-selected-label {
    overflow: hidden;
    color: #334155;
    font-size: 0.75rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .navigator-action-row {
    display: flex;
    gap: 0.25rem;
  }

  .navigator-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 44px;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    background: #ffffff;
    color: #334155;
    cursor: pointer;
  }

  .navigator-action:hover:not(:disabled) {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .navigator-action:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .navigator-action--danger:hover:not(:disabled) {
    border-color: #b91c1c;
    background: #fef2f2;
    color: #b91c1c;
  }

  .navigator-action:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }
</style>

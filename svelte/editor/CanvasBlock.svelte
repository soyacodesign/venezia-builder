<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dndzone, SHADOW_PLACEHOLDER_ITEM_ID } from 'svelte-dnd-action';
  import { blockRenderers } from '../blocks/registry';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import CanvasBlock from './CanvasBlock.svelte';

  interface Props {
    block: Block;
    selectedId?: string | null;
    onselect?: ((id: string) => void) | undefined;
    onmove?: ((id: string, parentId: string | null, index: number) => void) | undefined;
    depth?: number;
  }

  let { block, selectedId = null, onselect, onmove, depth = 0 }: Props = $props();
  const isSelected = $derived(block.id === selectedId);
  const isContainer = $derived(block.type === 'container');
  const Renderer = $derived(blockRenderers[block.type]);
  const children = $derived(block.children ?? []);
  const blockLabel = $derived(translateBlockLabel(getBlockSchema(block.type)?.label ?? block.type));

  function handleNestedFinalize(
    event: CustomEvent<{ items: Block[]; info?: { id?: string } }>,
  ): void {
    const movedId = event.detail.info?.id;
    if (!movedId || movedId === SHADOW_PLACEHOLDER_ITEM_ID || !onmove) return;
    const index = event.detail.items.findIndex((item) => item.id === movedId);
    if (index >= 0) onmove(movedId, block.id, index);
  }
</script>

<div
  id={block.advanced?.anchorId}
  data-block-id={block.id}
  class={`builder-block builder-block-${block.type}`}
  class:is-selected={isSelected}
  class:is-nested={depth > 0}
  onclick={(event) => {
    event.stopPropagation();
    onselect?.(block.id);
  }}
  role="presentation"
>
  <button
    type="button"
    class="block-select"
    aria-pressed={isSelected}
    aria-label={t('editor.canvas.selectBlock', { type: blockLabel })}
    onclick={(event) => {
      event.stopPropagation();
      onselect?.(block.id);
    }}
  >
    <span class="block-select__label">{t('editor.canvas.select')}</span>
  </button>

  {#if isContainer}
    <div class="block-content block-content--container">
      <div class="sb-container">
        <div
          class="sb-container-inner nested-flow"
          use:dndzone={{ items: children, flipDurationMs: 150 }}
          onfinalize={handleNestedFinalize}
        >
          {#each children as child (child.id)}
            <CanvasBlock block={child} {selectedId} {onselect} {onmove} depth={depth + 1} />
          {/each}
          {#if children.length === 0}
            <p class="container-empty">{t('editor.canvas.emptyContainer')}</p>
          {/if}
        </div>
      </div>
    </div>
  {:else}
    <div class="block-content" inert>
      {#if Renderer}
        <Renderer
          id={block.id}
          content={block.content}
          styles={block.styles}
          advanced={block.advanced}
          children={block.children}
        />
      {:else}
        <div class="block-preview-placeholder">
          <span class="block-type-badge">{block.type}</span>
          <span class="block-id-label">#{block.id}</span>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .builder-block {
    position: relative;
    border: 1px dashed #94a3b8;
    border-radius: var(--sb-border-radius, 4px);
    padding: 1.5rem;
  }

  .builder-block.is-nested {
    border-color: #cbd5e1;
  }

  .builder-block.is-selected {
    border-style: solid;
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgb(37 99 235 / 0.25);
  }

  .block-select {
    position: absolute;
    inset: 0;
    z-index: 2;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 2px solid transparent;
    border-radius: inherit;
    background: transparent;
    cursor: pointer;
  }

  .block-select:hover {
    border-color: rgb(37 99 235 / 0.35);
  }

  .block-select:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .block-select__label {
    position: absolute;
    top: 0.375rem;
    left: 0.375rem;
    min-height: 44px;
    padding: 0.25rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    background: #ffffff;
    color: #334155;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 2rem;
  }

  .block-select:hover .block-select__label {
    background: #f1f5f9;
  }

  .block-content {
    position: relative;
    z-index: 1;
    pointer-events: none;
  }

  .block-content--container {
    pointer-events: auto;
    padding: 1rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
  }

  .block-preview-placeholder {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .block-type-badge {
    background: #e2e8f0;
    color: #334155;
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    font-weight: 600;
    font-size: 0.875rem;
    text-transform: uppercase;
  }

  .block-id-label {
    color: #64748b;
    font-size: 0.875rem;
  }

  .container-empty {
    margin: 0;
    padding: 1rem;
    border: 1px dashed #cbd5e1;
    border-radius: 0.375rem;
    color: #475569;
    font-size: 0.875rem;
    text-align: center;
  }

  .nested-flow {
    min-height: 2rem;
  }
</style>

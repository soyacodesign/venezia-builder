<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dndzone } from 'svelte-dnd-action';
  import { blockRenderers } from '../blocks/registry';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';

  interface Props {
    blocks: Block[];
    selectedId?: string | null;
    device?: 'desktop' | 'tablet' | 'mobile';
    onselect?: (id: string) => void;
    onpreviewreorder?: (blocks: Block[]) => void;
    onreorder?: (blocks: Block[]) => void;
  }

  let {
    blocks,
    selectedId = null,
    device = 'desktop',
    onselect,
    onpreviewreorder,
    onreorder,
  }: Props = $props();

  function handleDndConsider(e: CustomEvent<{ items: Block[] }>) {
    if (onpreviewreorder) {
      onpreviewreorder(e.detail.items);
    }
  }

  function handleDndFinalize(e: CustomEvent<{ items: Block[] }>) {
    if (onreorder) {
      onreorder(e.detail.items);
    }
  }
</script>

<div
  id="editor-canvas"
  class="canvas-viewport"
  role="group"
  aria-label={t('editor.canvas.label')}
  tabindex="-1"
>
  <main class={`canvas-container canvas-container--${device}`} data-device={device}>
    {#if blocks.length === 0}
      <div class="canvas-empty">
        <p>{t('editor.canvas.empty')}</p>
      </div>
    {:else}
      <div
        class="blocks-flow"
        use:dndzone={{ items: blocks, flipDurationMs: 150 }}
        onconsider={handleDndConsider}
        onfinalize={handleDndFinalize}
      >
        {#each blocks as block (block.id)}
          {@const Renderer = blockRenderers[block.type]}
          {@const isSelected = block.id === selectedId}
          {@const blockLabel = translateBlockLabel(getBlockSchema(block.type)?.label ?? block.type)}
          <div
            id={block.advanced?.anchorId}
            data-block-id={block.id}
            class={`builder-block builder-block-${block.type}`}
            class:is-selected={isSelected}
          >
            <button
              type="button"
              class="block-select"
              aria-pressed={isSelected}
              aria-label={t('editor.canvas.selectBlock', { type: blockLabel })}
              onclick={() => onselect?.(block.id)}
            >
              <span class="block-select__label">{t('editor.canvas.select')}</span>
            </button>
            <div class="block-content" inert>
              {#if Renderer}
                <Renderer
                  id={block.id}
                  content={block.content}
                  styles={block.styles}
                  advanced={block.advanced}
                />
              {:else}
                <div class="block-preview-placeholder">
                  <span class="block-type-badge">{block.type}</span>
                  <span class="block-id-label">#{block.id}</span>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </main>
</div>

<style>
  .canvas-viewport {
    flex: 1;
    overflow-y: auto;
    background: #f1f5f9;
    padding: 2rem;
    display: flex;
    justify-content: center;
    box-sizing: border-box;
  }

  .canvas-viewport:focus {
    outline: none;
  }

  .canvas-viewport:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  .canvas-container {
    width: 100%;
    max-width: var(--sb-container-width, 1200px);
    background: var(--sb-c-background, #ffffff);
    color: var(--sb-c-text, #0f172a);
    min-height: 80vh;
    box-shadow:
      0 4px 6px -1px rgb(0 0 0 / 0.1),
      0 2px 4px -2px rgb(0 0 0 / 0.1);
    border-radius: var(--sb-border-radius, 4px);
    padding: 2rem;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    transition: max-width 0.2s ease;
  }

  .canvas-container--tablet {
    max-width: 768px;
  }

  .canvas-container--mobile {
    max-width: 390px;
  }

  .canvas-empty {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px dashed #cbd5e1;
    border-radius: var(--sb-border-radius, 4px);
    color: #64748b;
    font-size: 1.125rem;
    margin: 2rem;
  }

  .blocks-flow {
    display: flex;
    flex-direction: column;
    gap: var(--sb-section-gap, 2rem);
  }

  .builder-block {
    position: relative;
    border: 1px dashed #94a3b8;
    border-radius: var(--sb-border-radius, 4px);
    padding: 1.5rem;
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

  @media (max-width: 1024px) {
    .canvas-viewport {
      padding: 1rem;
    }

    .canvas-container {
      padding: 1rem;
      min-height: 40vh;
    }
  }
</style>

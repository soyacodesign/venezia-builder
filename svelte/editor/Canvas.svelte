<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dndzone } from 'svelte-dnd-action';
  import { blockRenderers } from '../blocks/registry';
  import { t } from '../i18n';

  interface Props {
    blocks: Block[];
    onselect?: (id: string) => void;
    onpreviewreorder?: (blocks: Block[]) => void;
    onreorder?: (blocks: Block[]) => void;
  }

  let { blocks, onselect, onpreviewreorder, onreorder }: Props = $props();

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

<div class="canvas-viewport" role="region" aria-label={t('editor.canvas.label')}>
  <main class="canvas-container">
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
          <section
            id={block.advanced?.anchorId}
            data-block-id={block.id}
            class={`builder-block builder-block-${block.type}`}
            tabindex="0"
            role="button"
            onclick={() => onselect?.(block.id)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onselect?.(block.id);
              }
            }}
          >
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
          </section>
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
</style>

<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dndzone } from 'svelte-dnd-action';
  import { t } from '../i18n';
  import CanvasBlock from './CanvasBlock.svelte';

  interface Props {
    blocks: Block[];
    selectedId?: string | null;
    device?: 'desktop' | 'tablet' | 'mobile';
    preview?: boolean;
    onselect?: (id: string) => void;
    onpreviewreorder?: (blocks: Block[]) => void;
    onreorder?: (blocks: Block[]) => void;
    onmove?: (id: string, parentId: string | null, index: number) => void;
    onmoveup?: (id: string) => void;
    onmovedown?: (id: string) => void;
    onduplicate?: (id: string) => void;
    onremove?: (id: string) => void;
  }

  let {
    blocks,
    selectedId = null,
    device = 'desktop',
    preview = false,
    onselect,
    onpreviewreorder,
    onreorder,
    onmove,
    onmoveup,
    onmovedown,
    onduplicate,
    onremove,
  }: Props = $props();

  function handleDndConsider(e: CustomEvent<{ items: Block[]; info?: { id?: string } }>) {
    const movedId = e.detail.info?.id;
    if (!movedId || !blocks.some((block) => block.id === movedId)) return;
    if (onpreviewreorder) {
      onpreviewreorder(e.detail.items);
    }
  }

  function handleDndFinalize(e: CustomEvent<{ items: Block[]; info?: { id?: string } }>) {
    const movedId = e.detail.info?.id;
    if (movedId && onmove) {
      const index = e.detail.items.findIndex((block) => block.id === movedId);
      if (index >= 0) {
        onmove(movedId, null, index);
      }
      return;
    }
    if (onreorder) {
      onreorder(e.detail.items);
    }
  }
</script>

<div
  id="editor-canvas"
  class="canvas-viewport"
  class:canvas-viewport--preview={preview}
  role="group"
  aria-label={t('editor.canvas.label')}
  tabindex="-1"
>
  <main
    class={`canvas-container canvas-container--${device}`}
    class:canvas-container--preview={preview}
    data-device={device}
  >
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
        {#each blocks as block, index (block.id)}
          <CanvasBlock
            {block}
            {selectedId}
            {onselect}
            {onmove}
            {onmoveup}
            {onmovedown}
            {onduplicate}
            {onremove}
            canMoveUp={index > 0}
            canMoveDown={index < blocks.length - 1}
            {preview}
          />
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

  .canvas-viewport--preview {
    padding: 1rem;
  }

  .canvas-viewport--preview .blocks-flow {
    pointer-events: none;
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

  .canvas-container--preview {
    box-shadow: none;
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

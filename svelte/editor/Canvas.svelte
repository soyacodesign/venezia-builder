<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dndzone } from 'svelte-dnd-action';
  import { Plus } from '@lucide/svelte';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { t } from '../i18n';
  import CanvasBlock from './CanvasBlock.svelte';
  import { isBlockDrag, readDraggedBlockType } from './blockDrag';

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
    onrequestinsert?: (parentId: string | null, index: number) => void;
    oninsert?: (type: string, parentId: string | null, index: number) => void;
    onupdatecontent?: (id: string, patch: Record<string, unknown>) => void;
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
    onrequestinsert,
    oninsert,
    onupdatecontent,
  }: Props = $props();

  let emptyDragOver = $state(false);

  function handleEmptyDragOver(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    emptyDragOver = true;
  }

  function handleEmptyDrop(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    emptyDragOver = false;
    const type = readDraggedBlockType(event);
    if (!type || !getBlockSchema(type)) return;
    oninsert?.(type, null, 0);
  }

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
      <div
        class="canvas-empty"
        class:canvas-empty--drag-over={emptyDragOver}
        role="presentation"
        ondragover={handleEmptyDragOver}
        ondragleave={() => (emptyDragOver = false)}
        ondrop={handleEmptyDrop}
      >
        <p>{t('editor.canvas.empty')}</p>
        {#if !preview}
          <button
            type="button"
            class="canvas-empty__add"
            onclick={() => onrequestinsert?.(null, 0)}
          >
            <Plus size={16} aria-hidden="true" />
            {t('editor.insertWidget')}
          </button>
        {/if}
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
            {onrequestinsert}
            {oninsert}
            {onupdatecontent}
            parentId={null}
            blockIndex={index}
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

  .canvas-container--tablet :global(.sb-hide-tablet),
  .canvas-container--mobile :global(.sb-hide-tablet),
  .canvas-container--mobile :global(.sb-hide-mobile) {
    display: none !important;
  }

  .canvas-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    border: 2px dashed #cbd5e1;
    border-radius: var(--sb-border-radius, 4px);
    color: #64748b;
    font-size: 1.125rem;
    margin: 2rem;
  }

  .canvas-empty--drag-over {
    border-color: #2563eb;
    background: #eff6ff;
  }

  .canvas-empty__add {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 44px;
    padding: 0.5rem 1rem;
    border: 1px solid #2563eb;
    border-radius: 0.375rem;
    background: #2563eb;
    color: #ffffff;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .canvas-empty__add:hover {
    background: #1d4ed8;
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

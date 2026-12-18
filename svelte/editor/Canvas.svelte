<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dragHandleZone } from 'svelte-dnd-action';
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
    onreorder?: (blocks: Block[]) => void;
    onmove?: (id: string, parentId: string | null, index: number) => void;
    onmoveup?: (id: string) => void;
    onmovedown?: (id: string) => void;
    onduplicate?: (id: string) => void;
    onremove?: (id: string) => void;
    onrequestinsert?: (parentId: string | null, index: number) => void;
    oninsert?: (type: string, parentId: string | null, index: number) => void;
    onupdatecontent?: (id: string, patch: Record<string, unknown>) => void;
    onapplycontainerpreset?: (id: string, widths: readonly number[]) => void;
    onaddchildcontainer?: (parentId: string) => void;
  }

  let {
    blocks,
    selectedId = null,
    device = 'desktop',
    preview = false,
    onselect,
    onreorder,
    onmove,
    onmoveup,
    onmovedown,
    onduplicate,
    onremove,
    onrequestinsert,
    oninsert,
    onupdatecontent,
    onapplycontainerpreset,
    onaddchildcontainer,
  }: Props = $props();

  let emptyDragOver = $state(false);
  let dragPreview = $state<Block[] | null>(null);
  const shownBlocks = $derived(dragPreview ?? blocks);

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
    if (!e.detail.info?.id) return;
    dragPreview = e.detail.items;
  }

  function handleDndFinalize(e: CustomEvent<{ items: Block[]; info?: { id?: string } }>) {
    const movedId = e.detail.info?.id;
    const items = e.detail.items;
    dragPreview = null;
    if (movedId && onmove) {
      const index = items.findIndex((block) => block.id === movedId);
      if (index >= 0) {
        onmove(movedId, null, index);
      }
      return;
    }
    if (onreorder) {
      onreorder(items);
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
    {#if shownBlocks.length === 0}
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
            onclick={() => oninsert?.('container', null, 0)}
          >
            <Plus size={16} aria-hidden="true" />
            {t('editor.insertContainer')}
          </button>
        {/if}
      </div>
    {:else}
      <div
        class="blocks-flow"
        use:dragHandleZone={{ items: shownBlocks, flipDurationMs: 150 }}
        onconsider={handleDndConsider}
        onfinalize={handleDndFinalize}
      >
        {#each shownBlocks as block, index (block.id)}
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
            {onapplycontainerpreset}
            {onaddchildcontainer}
            parentId={null}
            blockIndex={index}
            canMoveUp={index > 0}
            canMoveDown={index < shownBlocks.length - 1}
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
    background: var(--vz-editor-canvas-bg);
    padding: 2rem;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    box-sizing: border-box;
  }

  .canvas-viewport:focus {
    outline: none;
  }

  .canvas-viewport:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: -2px;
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
    background-color: var(--sb-page-bg-color, var(--sb-c-background, #ffffff));
    background-image: var(--sb-page-bg-image, none);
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
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    width: min(560px, 100%);
    min-height: 220px;
    margin: auto;
    padding: 2rem;
    box-sizing: border-box;
    border: 2px dashed var(--vz-editor-border-strong);
    border-radius: var(--vz-editor-radius-md);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-md);
    line-height: var(--vz-editor-line-body);
  }

  .canvas-empty--drag-over {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
  }

  .canvas-empty__add {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: var(--vz-editor-control-height);
    padding: 0 1rem;
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
    font-weight: 500;
    line-height: var(--vz-editor-line-button);
    cursor: pointer;
  }

  .canvas-empty__add:hover {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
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

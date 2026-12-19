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
    oninsertpreset?: (widths: readonly number[]) => void;
    onopentemplates?: () => void;
    onquickinsert?: () => void;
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
    oninsertpreset,
    onopentemplates,
    onquickinsert,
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
        class:canvas-empty--preview={preview}
        role="presentation"
        ondragover={handleEmptyDragOver}
        ondragleave={() => (emptyDragOver = false)}
        ondrop={handleEmptyDrop}
      >
        {#if preview}
          <p class="canvas-empty__preview-copy">{t('editor.canvas.empty')}</p>
        {:else}
          <div class="canvas-empty__starter">
            <div class="canvas-empty__intro">
              <h2 class="canvas-empty__title">{t('editor.canvas.emptyTitle')}</h2>
              <p class="canvas-empty__copy">{t('editor.canvas.empty')}</p>
            </div>
            <div class="canvas-empty__actions">
              <button
                type="button"
                class="canvas-empty__add"
                onclick={() => oninsert?.('container', null, 0)}
              >
                <Plus size={16} aria-hidden="true" />
                {t('editor.insertContainer')}
              </button>
            </div>
            <p class="canvas-empty__or">
              <span class="canvas-empty__or-line" aria-hidden="true"></span>
              <span>{t('editor.canvas.orStartWith')}</span>
              <span class="canvas-empty__or-line" aria-hidden="true"></span>
            </p>
            <div class="canvas-empty__grid" role="group" aria-label={t('editor.canvas.quickStart')}>
              <button
                type="button"
                class="canvas-empty__card"
                data-starter="widget"
                onclick={() => onquickinsert?.()}
              >
                <span class="canvas-empty__thumb canvas-empty__thumb--widget" aria-hidden="true">
                  <span class="canvas-empty__widget-grid">
                    <span class="canvas-empty__widget-glyph canvas-empty__widget-glyph--heading"
                    ></span>
                    <span class="canvas-empty__widget-glyph canvas-empty__widget-glyph--image"
                    ></span>
                    <span class="canvas-empty__widget-glyph canvas-empty__widget-glyph--lines"
                    ></span>
                    <span class="canvas-empty__widget-glyph canvas-empty__widget-glyph--button"
                    ></span>
                  </span>
                </span>
                <span class="canvas-empty__card-body">
                  <span class="canvas-empty__card-title">{t('editor.canvas.addWidget')}</span>
                  <span class="canvas-empty__card-hint">{t('editor.canvas.addWidgetHint')}</span>
                </span>
              </button>
              <button
                type="button"
                class="canvas-empty__card"
                data-starter="columns"
                onclick={() => oninsertpreset?.([50, 50])}
              >
                <span class="canvas-empty__thumb canvas-empty__thumb--columns" aria-hidden="true">
                  <span class="canvas-empty__wire canvas-empty__wire--column"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--column"></span>
                </span>
                <span class="canvas-empty__card-body">
                  <span class="canvas-empty__card-title">{t('editor.canvas.twoColumns')}</span>
                  <span class="canvas-empty__card-hint">{t('editor.canvas.twoColumnsHint')}</span>
                </span>
              </button>
              <button
                type="button"
                class="canvas-empty__card"
                data-starter="hero"
                onclick={() => oninsert?.('hero', null, 0)}
              >
                <span class="canvas-empty__thumb canvas-empty__thumb--hero" aria-hidden="true">
                  <span class="canvas-empty__wire canvas-empty__wire--eyebrow"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--heading"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--copy"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--cta"></span>
                </span>
                <span class="canvas-empty__card-body">
                  <span class="canvas-empty__card-title">{t('editor.canvas.heroSection')}</span>
                  <span class="canvas-empty__card-hint">{t('editor.canvas.heroSectionHint')}</span>
                </span>
              </button>
              <button
                type="button"
                class="canvas-empty__card"
                data-starter="templates"
                onclick={() => onopentemplates?.()}
              >
                <span class="canvas-empty__thumb canvas-empty__thumb--templates" aria-hidden="true">
                  <span class="canvas-empty__wire canvas-empty__wire--tile"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--tile"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--tile"></span>
                  <span class="canvas-empty__wire canvas-empty__wire--tile"></span>
                </span>
                <span class="canvas-empty__card-body">
                  <span class="canvas-empty__card-title">{t('editor.templates')}</span>
                  <span class="canvas-empty__card-hint">{t('editor.canvas.templatesHint')}</span>
                </span>
              </button>
            </div>
            <p class="canvas-empty__shortcut">
              <span>{t('editor.canvas.quickInsertPrefix')}</span>
              <kbd>/</kbd>
              <span>{t('editor.canvas.quickInsertSuffix')}</span>
            </p>
          </div>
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

  /*
   * The page canvas must match the published geometry. The viewport gutter is
   * an editor-only frame around the page, not part of the page layout; the
   * canvas itself adds no padding or borders.
   */
  .canvas-container {
    width: 100%;
    max-width: var(--sb-container-width, 1200px);
    background-color: var(--sb-page-bg-color, var(--sb-c-background, #ffffff));
    background-image: var(--sb-page-bg-image, none);
    color: var(--sb-c-text, #0f172a);
    min-height: 80vh;
    border-radius: 0;
    padding: 0;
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
    width: 100%;
    min-height: min(70vh, 640px);
    padding: clamp(1.5rem, 5vw, 3.5rem) clamp(1rem, 4vw, 2.5rem);
    box-sizing: border-box;
    border: 1px solid transparent;
    background: transparent;
    color: var(--vz-editor-canvas-text-secondary);
    font-family: var(--vz-editor-font-ui);
    font-size: var(--vz-editor-font-size-md);
    line-height: var(--vz-editor-line-body);
  }

  .canvas-empty--preview {
    min-height: 160px;
    border: 1px dashed var(--vz-editor-canvas-guide-soft);
  }

  .canvas-empty__preview-copy {
    margin: 0;
    text-align: center;
  }

  .canvas-empty--drag-over {
    border-color: var(--vz-editor-canvas-selection);
    box-shadow: inset 0 0 0 2px var(--vz-editor-canvas-selection-contrast);
    background: var(--vz-editor-primary-surface);
    color: var(--vz-editor-canvas-text);
  }

  .canvas-empty__starter {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    width: min(100%, 880px);
  }

  .canvas-empty__intro {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    text-align: center;
  }

  .canvas-empty__title {
    margin: 0;
    color: var(--vz-editor-canvas-text);
    font-size: clamp(1.5rem, 2.4vw, 2rem);
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.02em;
  }

  .canvas-empty__copy {
    max-width: 52ch;
    margin: 0;
    font-size: 0.9375rem;
    line-height: 1.5;
  }

  .canvas-empty__or {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    margin: 0;
    color: var(--vz-editor-canvas-text-secondary);
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.4;
  }

  .canvas-empty__or-line {
    flex: 1;
    height: 1px;
    background: var(--vz-editor-canvas-control-border);
  }

  .canvas-empty__grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .canvas-empty__card {
    display: flex;
    flex-direction: column;
    min-height: 150px;
    padding: 0;
    border: 1px solid var(--vz-editor-canvas-control-border);
    border-radius: var(--vz-editor-radius-lg);
    background: #ffffff;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  .canvas-empty__card:hover {
    border-color: var(--vz-editor-canvas-selection);
    box-shadow: var(--vz-editor-canvas-control-shadow);
  }

  .canvas-empty__card:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: 2px;
  }

  .canvas-empty__thumb {
    display: grid;
    place-items: center;
    min-height: 88px;
    padding: 0.75rem;
    box-sizing: border-box;
    background: var(--vz-editor-canvas-surface-muted);
    border-bottom: 1px solid var(--vz-editor-canvas-control-border);
  }

  .canvas-empty__wire {
    display: block;
    border: 1px solid var(--vz-editor-canvas-guide);
    border-radius: 3px;
    background: #ffffff;
  }

  .canvas-empty__widget-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 0.35rem;
    width: 62%;
    height: 46px;
    align-items: center;
  }

  .canvas-empty__widget-glyph {
    display: block;
    border-radius: 3px;
  }

  .canvas-empty__widget-glyph--heading {
    width: 100%;
    height: 7px;
    border-radius: 2px;
    background: var(--vz-editor-canvas-text);
  }

  .canvas-empty__widget-glyph--image {
    justify-self: start;
    width: 20px;
    height: 20px;
    border: 1px solid var(--vz-editor-canvas-guide);
    background:
      radial-gradient(
        circle at 35% 35%,
        var(--vz-editor-canvas-selection) 0 2px,
        transparent 2.5px
      ),
      #ffffff;
  }

  .canvas-empty__widget-glyph--lines {
    width: 100%;
    height: 16px;
    background: repeating-linear-gradient(
      to bottom,
      var(--vz-editor-canvas-guide-soft) 0 2px,
      transparent 2px 7px
    );
  }

  .canvas-empty__widget-glyph--button {
    justify-self: start;
    width: 72%;
    height: 10px;
    border-radius: 999px;
    background: var(--vz-editor-canvas-selection);
  }

  .canvas-empty__thumb--columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.35rem;
    padding-inline: 22%;
  }

  .canvas-empty__wire--column {
    width: 100%;
    height: 46px;
  }

  .canvas-empty__thumb--hero {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0.3rem;
    padding-inline: 20%;
  }

  .canvas-empty__wire--eyebrow {
    width: 22%;
    height: 4px;
    border: none;
    border-radius: 999px;
    background: var(--vz-editor-canvas-selection);
  }

  .canvas-empty__wire--heading {
    width: 84%;
    height: 9px;
    border: none;
    border-radius: 2px;
    background: var(--vz-editor-canvas-text);
  }

  .canvas-empty__wire--copy {
    width: 64%;
    height: 5px;
    border: none;
    border-radius: 999px;
    background: var(--vz-editor-canvas-guide-soft);
  }

  .canvas-empty__wire--cta {
    width: 34%;
    height: 12px;
    border: none;
    border-radius: 2px;
    background: var(--vz-editor-canvas-selection);
  }

  .canvas-empty__thumb--templates {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.3rem;
    padding-inline: 22%;
  }

  .canvas-empty__wire--tile {
    width: 100%;
    height: 18px;
  }

  .canvas-empty__card-body {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.7rem 0.8rem 0.8rem;
  }

  .canvas-empty__card-title {
    color: var(--vz-editor-canvas-text);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .canvas-empty__card-hint {
    color: var(--vz-editor-canvas-text-secondary);
    font-size: 0.75rem;
    line-height: 1.35;
  }

  .canvas-empty__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.65rem 0.9rem;
  }

  .canvas-empty__add {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: var(--vz-editor-control-height);
    padding: 0 1.1rem;
    border: 1px solid var(--vz-editor-canvas-action-bg);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-canvas-action-bg);
    color: var(--vz-editor-canvas-action-fg);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
  }

  .canvas-empty__add:hover {
    background: var(--vz-editor-canvas-action-bg-hover);
    border-color: var(--vz-editor-canvas-action-bg-hover);
  }

  .canvas-empty__add:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: 2px;
  }

  .canvas-empty__shortcut {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    width: 100%;
    margin: 0;
    color: var(--vz-editor-canvas-text-secondary);
    font-size: 0.75rem;
    line-height: 1.4;
  }

  .canvas-empty__shortcut kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.4rem;
    padding: 0.05rem 0.3rem;
    border: 1px solid var(--vz-editor-canvas-guide);
    border-radius: 4px;
    background: var(--vz-editor-canvas-surface-muted);
    color: var(--vz-editor-canvas-text);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .blocks-flow {
    display: flex;
    flex-direction: column;
    gap: var(--sb-section-gap, 2rem);
  }

  @media (max-width: 1024px) {
    .canvas-viewport {
      padding: 2rem 1rem 1rem;
    }

    .canvas-viewport--preview {
      padding: 1rem;
    }

    .canvas-container {
      min-height: 40vh;
    }

    .canvas-empty {
      min-height: 40vh;
      padding: 1.5rem 1rem;
    }

    .canvas-empty__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 520px) {
    .canvas-empty__actions {
      align-items: stretch;
    }

    .canvas-empty__add {
      width: 100%;
    }

    .canvas-empty__shortcut {
      justify-content: center;
    }
  }
</style>

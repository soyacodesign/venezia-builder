<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { dragHandle, dragHandleZone, SHADOW_PLACEHOLDER_ITEM_ID } from 'svelte-dnd-action';
  import {
    ArrowDown,
    ArrowUp,
    Copy,
    EllipsisVertical,
    GripVertical,
    Pencil,
    Plus,
    Trash,
  } from '@lucide/svelte';
  import { blockRenderers } from '../blocks/registry';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import { resolveContainerDirection } from '../../core/blocks/container/layout';
  import { CONTAINER_PRESETS } from '../../core/blocks/container/presets';
  import { dropSide, isBlockDrag, readDraggedBlockType } from './blockDrag';
  import InlineEditor from './InlineEditor.svelte';
  import BlockContextMenu from './BlockContextMenu.svelte';
  import { registerOpenContextMenu, unregisterOpenContextMenu } from './contextMenuRegistry';
  import CanvasBlock from './CanvasBlock.svelte';

  interface Props {
    block: Block;
    selectedId?: string | null;
    onselect?: ((id: string) => void) | undefined;
    onmove?: ((id: string, parentId: string | null, index: number) => void) | undefined;
    onmoveup?: ((id: string) => void) | undefined;
    onmovedown?: ((id: string) => void) | undefined;
    onduplicate?: ((id: string) => void) | undefined;
    onremove?: ((id: string) => void) | undefined;
    onrequestinsert?: ((parentId: string | null, index: number) => void) | undefined;
    oninsert?: ((type: string, parentId: string | null, index: number) => void) | undefined;
    onupdatecontent?: ((id: string, patch: Record<string, unknown>) => void) | undefined;
    onapplycontainerpreset?: ((id: string, widths: readonly number[]) => void) | undefined;
    onaddchildcontainer?: ((parentId: string) => void) | undefined;
    parentId?: string | null;
    blockIndex?: number;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    preview?: boolean;
    depth?: number;
  }

  let {
    block,
    selectedId = null,
    onselect,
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
    parentId = null,
    blockIndex = 0,
    canMoveUp = false,
    canMoveDown = false,
    preview = false,
    depth = 0,
  }: Props = $props();
  const isSelected = $derived(block.id === selectedId);
  const isContainer = $derived(block.type === 'container');
  const containerDirection = $derived(resolveContainerDirection(block.content));
  const Renderer = $derived(blockRenderers[block.type]);
  const children = $derived(block.children ?? []);
  const blockLabel = $derived(translateBlockLabel(getBlockSchema(block.type)?.label ?? block.type));
  const inlineEditable = $derived(
    !preview && (block.type === 'heading' || block.type === 'text' || block.type === 'button'),
  );
  let editingInline = $state(false);
  let dropPosition = $state<'before' | 'after' | null>(null);
  let emptyDropOver = $state(false);
  let menuPosition = $state<{ x: number; y: number } | null>(null);
  let dragChildren = $state<Block[] | null>(null);
  const shownChildren = $derived(dragChildren ?? children);

  $effect(() => {
    if (!inlineEditable) editingInline = false;
  });

  $effect(() => () => {
    unregisterOpenContextMenu(closeMenu);
  });

  function startInlineEditing(event: MouseEvent): void {
    if (!inlineEditable || editingInline) return;
    const target = event.target as Element | null;
    if (target?.closest('.block-toolbar, .insert-button')) return;
    event.preventDefault();
    event.stopPropagation();
    onselect?.(block.id);
    editingInline = true;
  }

  function finishInlineEditing(): void {
    editingInline = false;
  }

  function startEditFromButton(event: MouseEvent): void {
    event.stopPropagation();
    if (inlineEditable && onupdatecontent) {
      editingInline = true;
      return;
    }
    onselect?.(block.id);
  }

  function editInlineFromMenu(): void {
    editingInline = true;
  }

  function insertBeforeFromMenu(): void {
    onrequestinsert?.(parentId, blockIndex);
  }

  function insertAfterFromMenu(): void {
    onrequestinsert?.(parentId, blockIndex + 1);
  }

  function moveUpFromMenu(): void {
    onmoveup?.(block.id);
  }

  function moveDownFromMenu(): void {
    onmovedown?.(block.id);
  }

  function duplicateFromMenu(): void {
    onduplicate?.(block.id);
  }

  function removeFromMenu(): void {
    onremove?.(block.id);
  }

  function addChildContainerFromMenu(): void {
    onaddchildcontainer?.(block.id);
  }

  function closeMenu(): void {
    menuPosition = null;
    unregisterOpenContextMenu(closeMenu);
  }

  function showMenu(x: number, y: number): void {
    registerOpenContextMenu(closeMenu);
    menuPosition = { x, y };
  }

  function handleContextMenu(event: MouseEvent): void {
    if (preview) return;
    const target = event.target as Element | null;
    if (editingInline || target?.closest('input, textarea, select, [contenteditable="true"]')) {
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    onselect?.(block.id);
    let x = event.clientX;
    let y = event.clientY;
    if (x === 0 && y === 0) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      x = rect.left + 16;
      y = rect.top + 16;
    }
    showMenu(x, y);
  }

  function toggleMenuFromButton(event: MouseEvent): void {
    event.stopPropagation();
    if (menuPosition) {
      closeMenu();
      return;
    }
    onselect?.(block.id);
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    showMenu(rect.left, rect.bottom + 4);
  }

  function handleNestedConsider(
    event: CustomEvent<{ items: Block[]; info?: { id?: string } }>,
  ): void {
    if (!event.detail.info?.id) return;
    dragChildren = event.detail.items;
  }

  function handleNestedFinalize(
    event: CustomEvent<{ items: Block[]; info?: { id?: string } }>,
  ): void {
    const movedId = event.detail.info?.id;
    const items = event.detail.items;
    dragChildren = null;
    if (!movedId || movedId === SHADOW_PLACEHOLDER_ITEM_ID || !onmove) return;
    const index = items.findIndex((item) => item.id === movedId);
    if (index >= 0) onmove(movedId, block.id, index);
  }

  function handleDragOver(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    dropPosition = dropSide(event, event.currentTarget as HTMLElement);
  }

  function handleDragLeave(event: DragEvent): void {
    const current = event.currentTarget as HTMLElement;
    const related = event.relatedTarget as Node | null;
    if (related && current.contains(related)) return;
    dropPosition = null;
  }

  function handleDrop(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const side = dropPosition ?? dropSide(event, event.currentTarget as HTMLElement);
    dropPosition = null;
    const type = readDraggedBlockType(event);
    if (!type || !getBlockSchema(type) || !oninsert) return;
    oninsert(type, parentId, side === 'before' ? blockIndex : blockIndex + 1);
  }

  function handleEmptyDragOver(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    emptyDropOver = true;
  }

  function handleEmptyDragLeave(event: DragEvent): void {
    const current = event.currentTarget as HTMLElement;
    const related = event.relatedTarget as Node | null;
    if (related && current.contains(related)) return;
    emptyDropOver = false;
  }

  function handleEmptyDrop(event: DragEvent): void {
    if (preview || !isBlockDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    emptyDropOver = false;
    const type = readDraggedBlockType(event);
    if (!type || !getBlockSchema(type) || !oninsert) return;
    oninsert(type, block.id, 0);
  }
</script>

<div
  id={block.advanced?.anchorId}
  data-block-id={block.id}
  class={`builder-block builder-block-${block.type}`}
  class:is-selected={isSelected}
  class:is-nested={depth > 0}
  class:is-preview={preview}
  class:is-editing={editingInline}
  class:drop-before={dropPosition === 'before'}
  class:drop-after={dropPosition === 'after'}
  onclick={(event) => {
    if (preview) return;
    event.stopPropagation();
    onselect?.(block.id);
  }}
  ondblclick={startInlineEditing}
  oncontextmenu={handleContextMenu}
  role="presentation"
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
>
  {#if !preview}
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
    </button>

    <div
      class="block-toolbar"
      role="group"
      aria-label={t('editor.blockActions', { type: blockLabel })}
    >
      <span
        class="block-toolbar__btn block-toolbar__btn--handle"
        use:dragHandle
        aria-label={t('editor.dragBlock', { type: blockLabel })}
        title={t('editor.dragBlock', { type: blockLabel })}
      >
        <GripVertical size={16} aria-hidden="true" />
      </span>
      <span class="block-toolbar__name">{blockLabel}</span>
      <button
        type="button"
        class="block-toolbar__btn"
        aria-label={t('editor.editBlock', { type: blockLabel })}
        title={t('editor.editBlock', { type: blockLabel })}
        onclick={startEditFromButton}
      >
        <Pencil size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="block-toolbar__btn"
        disabled={!canMoveUp || !onmoveup}
        aria-label={t('editor.moveUpBlock', { type: blockLabel })}
        title={t('editor.moveUpBlock', { type: blockLabel })}
        onclick={(event) => {
          event.stopPropagation();
          onmoveup?.(block.id);
        }}
      >
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="block-toolbar__btn"
        disabled={!canMoveDown || !onmovedown}
        aria-label={t('editor.moveDownBlock', { type: blockLabel })}
        title={t('editor.moveDownBlock', { type: blockLabel })}
        onclick={(event) => {
          event.stopPropagation();
          onmovedown?.(block.id);
        }}
      >
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="block-toolbar__btn"
        disabled={!onduplicate}
        aria-label={t('editor.duplicateBlock', { type: blockLabel })}
        title={t('editor.duplicateBlock', { type: blockLabel })}
        onclick={(event) => {
          event.stopPropagation();
          onduplicate?.(block.id);
        }}
      >
        <Copy size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="block-toolbar__btn block-toolbar__btn--danger"
        disabled={!onremove}
        aria-label={t('editor.deleteBlock', { type: blockLabel })}
        title={t('editor.deleteBlock', { type: blockLabel })}
        onclick={(event) => {
          event.stopPropagation();
          onremove?.(block.id);
        }}
      >
        <Trash size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class="block-toolbar__btn"
        aria-haspopup="menu"
        aria-expanded={menuPosition !== null}
        aria-label={t('editor.blockMenu', { type: blockLabel })}
        title={t('editor.blockMenu', { type: blockLabel })}
        onclick={toggleMenuFromButton}
      >
        <EllipsisVertical size={16} aria-hidden="true" />
      </button>
    </div>

    {#if blockIndex === 0}
      <button
        type="button"
        class="insert-button insert-button--before"
        disabled={!onrequestinsert}
        aria-label={t('editor.insertBeforeBlock', { type: blockLabel })}
        title={t('editor.insertBeforeBlock', { type: blockLabel })}
        onclick={(event) => {
          event.stopPropagation();
          onrequestinsert?.(parentId, blockIndex);
        }}
      >
        <span class="insert-button__visual" aria-hidden="true"><Plus size={16} /></span>
      </button>
    {/if}
    <button
      type="button"
      class="insert-button insert-button--after"
      disabled={!onrequestinsert}
      aria-label={t('editor.insertAfterBlock', { type: blockLabel })}
      title={t('editor.insertAfterBlock', { type: blockLabel })}
      onclick={(event) => {
        event.stopPropagation();
        onrequestinsert?.(parentId, blockIndex + 1);
      }}
    >
      <span class="insert-button__visual" aria-hidden="true"><Plus size={16} /></span>
    </button>
  {/if}

  {#if isContainer}
    <div class="block-content block-content--container">
      <div class={`sb-container sb-container--${containerDirection} sb-${block.id}`}>
        <div
          class="sb-container-inner nested-flow"
          use:dragHandleZone={{ items: shownChildren, flipDurationMs: 150 }}
          onconsider={handleNestedConsider}
          onfinalize={handleNestedFinalize}
        >
          {#each shownChildren as child, index (child.id)}
            <CanvasBlock
              block={child}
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
              parentId={block.id}
              blockIndex={index}
              canMoveUp={index > 0}
              canMoveDown={index < shownChildren.length - 1}
              {preview}
              depth={depth + 1}
            />
          {/each}
          {#if shownChildren.length === 0 && !preview}
            <div
              class="container-empty"
              class:container-empty--drag-over={emptyDropOver}
              role="presentation"
              ondragover={handleEmptyDragOver}
              ondragleave={handleEmptyDragLeave}
              ondrop={handleEmptyDrop}
            >
              {#if onapplycontainerpreset && depth === 0}
                <div class="container-empty__picker">
                  <p class="container-empty__heading">{t('editor.containerStructure')}</p>
                  <div
                    class="container-empty__presets"
                    role="group"
                    aria-label={t('editor.containerStructure')}
                  >
                    {#each CONTAINER_PRESETS as preset (preset.id)}
                      {@const layout = preset.widths.map((width) => `${width}%`).join(' / ')}
                      <button
                        type="button"
                        class="container-empty__preset"
                        aria-label={t('editor.containerPreset', { layout })}
                        title={layout}
                        onclick={(event) => {
                          event.stopPropagation();
                          onapplycontainerpreset?.(block.id, preset.widths);
                        }}
                      >
                        <span
                          class="container-empty__bars"
                          aria-hidden="true"
                          style={`grid-template-columns: ${preset.widths.map((width) => `${width}fr`).join(' ')}`}
                        >
                          {#each preset.widths as _, index (index)}
                            <span class="container-empty__bar"></span>
                          {/each}
                        </span>
                      </button>
                    {/each}
                  </div>
                </div>
                <button
                  type="button"
                  class="container-empty__add"
                  disabled={!onrequestinsert}
                  onclick={(event) => {
                    event.stopPropagation();
                    onrequestinsert?.(block.id, 0);
                  }}
                >
                  <Plus size={16} aria-hidden="true" />
                  {t('editor.insertWidget')}
                </button>
              {:else}
                <div class="container-empty__drop">
                  <button
                    type="button"
                    class="container-empty__add container-empty__add--round"
                    disabled={!onrequestinsert}
                    aria-label={t('editor.insertWidget')}
                    title={t('editor.insertWidget')}
                    onclick={(event) => {
                      event.stopPropagation();
                      onrequestinsert?.(block.id, 0);
                    }}
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                  <p class="container-empty__drop-hint">{t('editor.dropWidgetHere')}</p>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>
  {:else}
    <div class="block-content" class:is-editing={editingInline} inert={!editingInline}>
      {#if editingInline}
        <InlineEditor
          {block}
          onchange={(patch) => onupdatecontent?.(block.id, patch)}
          onfinish={finishInlineEditing}
        />
      {:else if Renderer}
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

  {#if menuPosition && !preview}
    <BlockContextMenu
      x={menuPosition.x}
      y={menuPosition.y}
      label={blockLabel}
      {inlineEditable}
      canEditInline={Boolean(onupdatecontent)}
      {canMoveUp}
      {canMoveDown}
      oneditinline={inlineEditable && onupdatecontent ? editInlineFromMenu : undefined}
      oninsertbefore={onrequestinsert ? insertBeforeFromMenu : undefined}
      oninsertafter={onrequestinsert ? insertAfterFromMenu : undefined}
      onaddcontainer={isContainer && onaddchildcontainer ? addChildContainerFromMenu : undefined}
      onmoveup={onmoveup ? moveUpFromMenu : undefined}
      onmovedown={onmovedown ? moveDownFromMenu : undefined}
      onduplicate={onduplicate ? duplicateFromMenu : undefined}
      onremove={onremove ? removeFromMenu : undefined}
      onclose={closeMenu}
    />
  {/if}
</div>

<style>
  .builder-block {
    position: relative;
    box-sizing: border-box;
    max-width: 100%;
    border: 0;
    border-radius: 0;
    padding: 0;
  }

  /*
   * Selection and hover chrome are painted by pseudo-elements above page
   * content, so they never consume layout or shift the WYSIWYG geometry.
   * The selection ring pairs a dark outer stroke with the primary accent:
   * dark is visible on light pages, primary is visible on dark pages.
   */
  .builder-block::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;
    border-radius: 0;
    box-shadow: none;
    opacity: 0;
    pointer-events: none;
  }

  .builder-block.is-selected::after {
    opacity: 1;
    box-shadow:
      inset 0 0 0 2px var(--vz-editor-canvas-selection-contrast),
      inset 0 0 0 4px var(--vz-editor-canvas-selection);
  }

  .builder-block:not(.is-selected):not(.drop-before):not(.drop-after):hover:not(
      :has(.builder-block:hover)
    )::after {
    opacity: 1;
    box-shadow: inset 0 0 0 2px var(--vz-editor-canvas-hover);
  }

  .builder-block.is-preview::after {
    display: none;
  }

  .builder-block.is-preview .block-content--container {
    pointer-events: none;
  }

  .block-select {
    position: absolute;
    inset: 0;
    z-index: 2;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    cursor: pointer;
  }

  .block-select:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: -2px;
  }

  .builder-block.is-editing .block-select {
    visibility: hidden;
    pointer-events: none;
  }

  .block-toolbar {
    position: absolute;
    top: 0.25rem;
    right: 0.25rem;
    z-index: 4;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.125rem;
    max-width: calc(100% - 0.5rem);
    padding: 0.125rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-md);
    background: var(--vz-editor-bg-topbar);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 0.12s ease;
  }

  .builder-block.is-selected > .block-toolbar,
  .builder-block:hover:not(:has(.builder-block:hover)) > .block-toolbar,
  .builder-block:focus-within:not(:has(.builder-block:focus-within)):not(
      :has(.builder-block.is-selected)
    )
    > .block-toolbar {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .block-toolbar__name {
    max-width: 7rem;
    padding: 0 0.375rem;
    overflow: hidden;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .block-toolbar__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    padding: 0;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-primary);
    cursor: pointer;
  }

  .block-toolbar__btn:hover:not(:disabled) {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-accent-fg);
  }

  .block-toolbar__btn:disabled {
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .block-toolbar__btn--handle {
    touch-action: none;
    user-select: none;
  }

  .block-toolbar__btn--danger:hover:not(:disabled) {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  @media (max-width: 720px) {
    .block-toolbar {
      top: -1.75rem;
      right: 0;
      flex-wrap: nowrap;
      max-width: none;
    }

    .block-toolbar__name {
      display: none;
    }
  }

  .block-toolbar__btn:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: -2px;
  }

  .builder-block.drop-before::before,
  .builder-block.drop-after::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    z-index: 6;
    height: 4px;
    border-radius: 0;
    background: var(--vz-editor-canvas-selection);
    box-shadow: 0 0 0 1px var(--vz-editor-canvas-selection-contrast);
    pointer-events: none;
  }

  .builder-block.drop-before::after,
  .builder-block.drop-after::after {
    opacity: 0;
  }

  .builder-block.drop-before::before {
    top: -2px;
  }

  .builder-block.drop-after::before {
    bottom: -2px;
  }

  .insert-button {
    position: absolute;
    left: 50%;
    z-index: 5;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: none;
    border-radius: 9999px;
    background: transparent;
    cursor: pointer;
    opacity: 0;
    visibility: hidden;
    transform: translateX(-50%);
    transition: opacity 0.12s ease;
  }

  .insert-button--before {
    top: -22px;
  }

  .insert-button--after {
    bottom: -22px;
  }

  .insert-button__visual {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: 9999px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-accent-fg);
    box-shadow: var(--vz-editor-shadow-popover);
  }

  .insert-button:hover .insert-button__visual,
  .insert-button:focus-visible .insert-button__visual {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
  }

  .insert-button:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: 2px;
  }

  .builder-block.is-selected > .insert-button,
  .builder-block:hover:not(:has(.builder-block:hover)) > .insert-button,
  .builder-block:focus-within:not(:has(.builder-block:focus-within)):not(
      :has(.builder-block.is-selected)
    )
    > .insert-button {
    opacity: 1;
    visibility: visible;
  }

  @media (max-width: 720px) {
    .insert-button {
      top: auto;
      bottom: -22px;
      transform: none;
    }

    .insert-button--before {
      left: 0.25rem;
    }

    .insert-button--after {
      right: 0.25rem;
      left: auto;
    }
  }

  .block-content {
    position: relative;
    z-index: 1;
    pointer-events: none;
  }

  .block-content.is-editing {
    z-index: 3;
    pointer-events: auto;
  }

  .block-content--container {
    pointer-events: auto;
    padding: 0;
    border: 0;
    border-radius: 0;
  }

  .builder-block-container > .block-select {
    z-index: 0;
  }

  .builder-block-container > .block-content--container {
    z-index: 1;
  }

  .block-preview-placeholder {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-secondary);
  }

  .block-type-badge {
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-accent-fg);
    padding: 0.25rem 0.5rem;
    border-radius: var(--vz-editor-radius-sm);
    font-weight: 600;
    font-size: var(--vz-editor-font-size-sm);
    text-transform: uppercase;
  }

  .block-id-label {
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-sm);
  }

  .container-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    padding: 1rem;
    border: 1px dashed var(--vz-editor-canvas-guide-soft);
    border-radius: 0;
    background: transparent;
    color: var(--vz-editor-canvas-text-secondary);
    font-size: var(--vz-editor-font-size-sm);
    text-align: center;
  }

  .container-empty p {
    margin: 0;
  }

  .container-empty__picker {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
  }

  .container-empty__heading {
    color: var(--vz-editor-canvas-text);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
  }

  .container-empty__presets {
    display: grid;
    grid-template-columns: repeat(4, minmax(44px, 1fr));
    gap: 0.375rem;
    width: 100%;
    max-width: 340px;
  }

  .container-empty__preset {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 0.25rem;
    border: 1px solid var(--vz-editor-canvas-control-border);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-canvas-control-bg);
    cursor: pointer;
  }

  .container-empty__preset:hover {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-primary-surface);
  }

  .container-empty__preset:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: 2px;
  }

  .container-empty__bars {
    display: grid;
    gap: 2px;
    width: 100%;
    height: 22px;
  }

  .container-empty__bar {
    border-radius: 2px;
    background: var(--vz-editor-canvas-guide-soft);
  }

  .container-empty__preset:hover .container-empty__bar {
    background: var(--vz-editor-primary);
  }

  .container-empty--drag-over {
    border-color: var(--vz-editor-canvas-selection);
    box-shadow: inset 0 0 0 2px var(--vz-editor-canvas-selection-contrast);
    background: var(--vz-editor-primary-surface);
  }

  .container-empty__add {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 44px;
    padding: 0 0.75rem;
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .container-empty__add:hover {
    border-color: var(--vz-editor-primary-hover);
    background: var(--vz-editor-primary-hover);
  }

  .container-empty__add:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
    outline-offset: 2px;
  }

  .container-empty__drop {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.375rem;
    padding: 0.5rem;
  }

  .container-empty__add--round {
    width: 44px;
    height: 44px;
    min-height: 44px;
    padding: 0;
    justify-content: center;
    border: 1px solid var(--vz-editor-canvas-control-border);
    border-radius: 9999px;
    background: var(--vz-editor-canvas-control-bg);
    color: var(--vz-editor-canvas-control-color);
    box-shadow: var(--vz-editor-canvas-control-shadow);
  }

  .container-empty__add--round:hover {
    border-color: var(--vz-editor-canvas-control-border);
    background: var(--vz-editor-canvas-control-bg-hover);
    color: var(--vz-editor-canvas-control-color);
  }

  .container-empty__add--round:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring-canvas);
  }

  .container-empty__drop-hint {
    color: var(--vz-editor-canvas-text-secondary);
    font-size: var(--vz-editor-font-size-sm);
    font-style: italic;
  }

  .nested-flow {
    min-height: 0;
  }

  .builder-block:hover
    :global(.sb-carousel--autoplay.sb-carousel--pause-on-hover .sb-carousel-track) {
    animation-play-state: paused;
  }
</style>

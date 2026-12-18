<script lang="ts">
  import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash } from '@lucide/svelte';
  import { t } from '../i18n';

  interface Props {
    x: number;
    y: number;
    label: string;
    inlineEditable?: boolean;
    canEditInline?: boolean;
    canMoveUp?: boolean;
    canMoveDown?: boolean;
    oneditinline?: (() => void) | undefined;
    oninsertbefore?: (() => void) | undefined;
    oninsertafter?: (() => void) | undefined;
    onaddcontainer?: (() => void) | undefined;
    onmoveup?: (() => void) | undefined;
    onmovedown?: (() => void) | undefined;
    onduplicate?: (() => void) | undefined;
    onremove?: (() => void) | undefined;
    onclose: () => void;
  }

  let {
    x,
    y,
    label,
    inlineEditable = false,
    canEditInline = false,
    canMoveUp = false,
    canMoveDown = false,
    oneditinline,
    oninsertbefore,
    oninsertafter,
    onaddcontainer,
    onmoveup,
    onmovedown,
    onduplicate,
    onremove,
    onclose,
  }: Props = $props();

  let menuEl: HTMLDivElement | undefined;
  let previousFocus: HTMLElement | null = null;

  const showInlineEdit = $derived(inlineEditable && canEditInline && oneditinline !== undefined);
  const showAddContainer = $derived(onaddcontainer !== undefined);
  const showInsertGroup = $derived(oninsertbefore !== undefined || oninsertafter !== undefined);
  const showManageGroup = $derived(
    onmoveup !== undefined || onmovedown !== undefined || onduplicate !== undefined,
  );
  const showDelete = $derived(onremove !== undefined);

  function getItems(): HTMLButtonElement[] {
    if (!menuEl) return [];
    return Array.from(menuEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  }

  function focusItem(index: number): void {
    const items = getItems();
    if (items.length === 0) return;
    const next = ((index % items.length) + items.length) % items.length;
    items[next]?.focus();
  }

  function moveFocus(delta: number): void {
    const items = getItems();
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    focusItem(current < 0 ? 0 : current + delta);
  }

  function close(restoreFocus: boolean): void {
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus();
    onclose();
  }

  function choose(action: (() => void) | undefined): void {
    if (!action) return;
    const focusTarget = previousFocus;
    onclose();
    action();
    if (focusTarget?.isConnected) focusTarget.focus();
  }

  function handleKeydown(event: KeyboardEvent): void {
    event.stopPropagation();
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'ArrowDown':
        event.preventDefault();
        moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveFocus(-1);
        break;
      case 'Home':
        event.preventDefault();
        focusItem(0);
        break;
      case 'End':
        event.preventDefault();
        focusItem(-1);
        break;
      case 'Tab':
        event.preventDefault();
        close(true);
        break;
    }
  }

  function handleWindowClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Node && menuEl?.contains(target)) return;
    close(false);
  }

  function positionMenu(node: HTMLDivElement, nextX: number, nextY: number): void {
    const rect = node.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    node.style.left = `${Math.max(8, Math.min(nextX, maxLeft))}px`;
    node.style.top = `${Math.max(8, Math.min(nextY, maxTop))}px`;
  }

  function attachMenu(node: HTMLDivElement): void {
    const firstTime = menuEl !== node;
    if (firstTime) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      menuEl = node;
    }
    positionMenu(node, x, y);
    if (firstTime) focusItem(0);
  }
</script>

<svelte:window onclick={handleWindowClick} onresize={() => close(false)} />

<div
  {@attach attachMenu}
  class="block-context-menu"
  role="menu"
  tabindex="-1"
  aria-label={t('editor.blockActions', { type: label })}
  onclick={(event) => event.stopPropagation()}
  ondblclick={(event) => event.stopPropagation()}
  oncontextmenu={(event) => {
    event.preventDefault();
    event.stopPropagation();
  }}
  onkeydown={handleKeydown}
>
  {#if showInlineEdit}
    <button
      type="button"
      role="menuitem"
      tabindex="-1"
      class="block-context-menu__item"
      onclick={() => choose(oneditinline)}
    >
      <Pencil size={16} aria-hidden="true" />
      <span>{t('editor.inlineEdit', { type: label })}</span>
    </button>
  {/if}

  {#if showAddContainer}
    <button
      type="button"
      role="menuitem"
      tabindex="-1"
      class="block-context-menu__item"
      onclick={() => choose(onaddcontainer)}
    >
      <Plus size={16} aria-hidden="true" />
      <span>{t('editor.addChildContainer')}</span>
    </button>
  {/if}

  {#if showInlineEdit || showAddContainer}
    <div class="block-context-menu__separator" role="separator"></div>
  {/if}

  {#if showInsertGroup}
    {#if oninsertbefore}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class="block-context-menu__item"
        onclick={() => choose(oninsertbefore)}
      >
        <Plus size={16} aria-hidden="true" />
        <span>{t('editor.insertBeforeBlock', { type: label })}</span>
      </button>
    {/if}
    {#if oninsertafter}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class="block-context-menu__item"
        onclick={() => choose(oninsertafter)}
      >
        <Plus size={16} aria-hidden="true" />
        <span>{t('editor.insertAfterBlock', { type: label })}</span>
      </button>
    {/if}
    {#if showManageGroup || showDelete}
      <div class="block-context-menu__separator" role="separator"></div>
    {/if}
  {/if}

  {#if showManageGroup}
    {#if onmoveup}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class="block-context-menu__item"
        disabled={!canMoveUp}
        onclick={() => choose(onmoveup)}
      >
        <ArrowUp size={16} aria-hidden="true" />
        <span>{t('editor.moveUpBlock', { type: label })}</span>
      </button>
    {/if}
    {#if onmovedown}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class="block-context-menu__item"
        disabled={!canMoveDown}
        onclick={() => choose(onmovedown)}
      >
        <ArrowDown size={16} aria-hidden="true" />
        <span>{t('editor.moveDownBlock', { type: label })}</span>
      </button>
    {/if}
    {#if onduplicate}
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class="block-context-menu__item"
        onclick={() => choose(onduplicate)}
      >
        <Copy size={16} aria-hidden="true" />
        <span>{t('editor.duplicateBlock', { type: label })}</span>
      </button>
    {/if}
    {#if showDelete}
      <div class="block-context-menu__separator" role="separator"></div>
    {/if}
  {/if}

  {#if showDelete}
    <button
      type="button"
      role="menuitem"
      tabindex="-1"
      class="block-context-menu__item block-context-menu__item--danger"
      onclick={() => choose(onremove)}
    >
      <Trash size={16} aria-hidden="true" />
      <span>{t('editor.deleteBlock', { type: label })}</span>
    </button>
  {/if}
</div>

<style>
  .block-context-menu {
    position: fixed;
    z-index: 1100;
    display: flex;
    flex-direction: column;
    min-width: 220px;
    max-width: 280px;
    padding: 0.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-md);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    color-scheme: dark;
  }

  .block-context-menu__item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 44px;
    padding: 0.375rem 0.625rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    text-align: left;
    cursor: pointer;
  }

  .block-context-menu__item:hover:not(:disabled),
  .block-context-menu__item:focus-visible {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: -2px;
  }

  .block-context-menu__item:disabled {
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .block-context-menu__item--danger {
    color: var(--vz-editor-error-text);
  }

  .block-context-menu__item--danger:hover:not(:disabled),
  .block-context-menu__item--danger:focus-visible {
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    outline-color: var(--vz-editor-error);
  }

  .block-context-menu__separator {
    height: 1px;
    margin: 0.25rem 0;
    background: var(--vz-editor-divider);
  }
</style>

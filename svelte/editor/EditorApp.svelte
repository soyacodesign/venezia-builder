<script lang="ts">
  import type { StorageAdapter } from '../../core/storage/adapter';
  import { EditorStore } from '../stores/editorStore.svelte';
  import SiteSettingsPanel from '../settings/SiteSettingsPanel.svelte';
  import Canvas from './Canvas.svelte';
  import BlockPalette from './BlockPalette.svelte';
  import PropertiesPanel from './PropertiesPanel.svelte';
  import { t } from '../i18n';
  import type { MediaAdapter, MediaAsset } from '../media/types';
  import MediaLibrary from '../media/MediaLibrary.svelte';
  import { setMediaPicker } from '../media/mediaContext';
  import '../blocks/blocks.css';

  interface Props {
    adapter?: StorageAdapter;
    store?: EditorStore;
    mediaAdapter?: MediaAdapter | undefined;
  }

  let { adapter, store = new EditorStore(), mediaAdapter }: Props = $props();
  let mediaOpen = $state(false);
  let mediaCallback: ((asset: MediaAsset) => void) | null = null;

  // The picker context is intentionally created once from the initial adapter.
  // svelte-ignore state_referenced_locally
  if (mediaAdapter) {
    setMediaPicker({
      openPicker: (onSelect) => {
        mediaCallback = onSelect;
        mediaOpen = true;
      },
    });
  }

  let styleEl: HTMLStyleElement | undefined = $state();

  $effect(() => {
    const css = store.previewCss;
    if (styleEl) {
      // Inyeccion reactiva de CSS global + overrides de bloque via textContent (I8-10)
      // eslint-disable-next-line svelte/no-dom-manipulating
      styleEl.textContent = css;
    }
  });

  async function handleSave(): Promise<void> {
    if (!adapter) return;
    await store.save(adapter);
  }

  function handleKeydown(event: KeyboardEvent): void {
    const target = event.target;
    const isEditable =
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if (isEditable) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (event.shiftKey) {
        event.preventDefault();
        store.redo();
      } else {
        event.preventDefault();
        store.undo();
      }
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      store.redo();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} onfocusout={() => store.flushHistory()} />

<svelte:head>
  <style bind:this={styleEl}></style>
</svelte:head>

<div class="editor-app">
  <a class="skip-link" href="#editor-canvas">{t('editor.skipToCanvas')}</a>
  <header class="editor-topbar">
    <div class="topbar-branding">
      <span class="builder-logo">Venezia Builder</span>
    </div>
    <div class="topbar-actions">
      <div class="device-switcher" role="group" aria-label={t('editor.device.label')}>
        {#each ['desktop', 'tablet', 'mobile'] as const as device (device)}
          <button
            type="button"
            class="device-button"
            class:is-active={store.device === device}
            aria-pressed={store.device === device}
            onclick={() => store.setDevice(device)}
          >
            {t(`editor.device.${device}`)}
          </button>
        {/each}
      </div>
      {#if store.validationIssues.length > 0}
        <span class="status-error" role="alert">
          {t('validation.summary', { count: store.validationIssues.length })}
        </span>
      {:else if store.lastError}
        <span class="status-error" role="alert">{store.lastError}</span>
      {/if}
      <button
        type="button"
        class="history-button"
        disabled={!store.canUndo}
        onclick={() => store.undo()}
        title={t('editor.undo')}
        aria-label={t('editor.undo')}
      >
        {t('editor.undo')}
      </button>
      <button
        type="button"
        class="history-button"
        disabled={!store.canRedo}
        onclick={() => store.redo()}
        title={t('editor.redo')}
        aria-label={t('editor.redo')}
      >
        {t('editor.redo')}
      </button>
      {#if adapter}
        <button
          type="button"
          class="save-button"
          disabled={store.isSaving || !store.isDirty}
          onclick={handleSave}
        >
          {store.isSaving ? t('editor.saving') : t('editor.save')}
        </button>
      {/if}
    </div>
  </header>

  <div class="editor-workspace">
    <BlockPalette
      onadd={(type) => {
        const selected = store.selectedBlock;
        store.addBlock(type, selected?.type === 'container' ? selected.id : null);
      }}
    />
    <SiteSettingsPanel
      settings={store.settings}
      onchange={(updated) => store.updateSettings(updated)}
    />
    <Canvas
      blocks={store.blocks}
      selectedId={store.selectedBlockId}
      device={store.device}
      onselect={(id) => store.selectBlock(id)}
      onpreviewreorder={(blocks) => store.previewReorderBlocks(blocks)}
      onreorder={(blocks) => store.reorderBlocks(blocks)}
      onmove={(id, parentId, index) => store.moveBlock(id, parentId, index)}
    />
    <PropertiesPanel {store} />
  </div>

  {#if mediaAdapter}
    <MediaLibrary
      adapter={mediaAdapter}
      open={mediaOpen}
      onclose={() => {
        mediaOpen = false;
        mediaCallback = null;
      }}
      onselect={(asset) => {
        mediaCallback?.(asset);
        mediaOpen = false;
        mediaCallback = null;
      }}
    />
  {/if}
</div>

<style>
  .editor-app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    overflow: hidden;
    font-family:
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      'Segoe UI',
      Roboto,
      sans-serif;
  }

  .editor-app :global(:where(button, a, input, select, textarea, [tabindex]):focus-visible) {
    outline: 3px solid #60a5fa;
    outline-offset: 2px;
  }

  .skip-link {
    position: absolute;
    top: -100px;
    left: 0.5rem;
    z-index: 100;
    padding: 0.5rem 1rem;
    background: #2563eb;
    color: #ffffff;
    border-radius: 0 0 0.375rem 0.375rem;
    font-weight: 600;
    text-decoration: none;
  }

  .skip-link:focus {
    top: 0;
  }

  .editor-topbar {
    height: 56px;
    background: #0f172a;
    color: #f8fafc;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1.5rem;
    border-bottom: 1px solid #334155;
    flex-shrink: 0;
  }

  .builder-logo {
    font-weight: 700;
    font-size: 1.125rem;
    letter-spacing: -0.025em;
  }

  .topbar-actions {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .status-error {
    color: #f87171;
    font-size: 0.875rem;
  }

  .save-button {
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 4px;
    padding: 0.5rem 1.25rem;
    font-weight: 600;
    font-size: 0.875rem;
    min-height: 44px;
    cursor: pointer;
  }

  .save-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .device-switcher {
    display: inline-flex;
    gap: 0.25rem;
    padding: 0.125rem;
    border: 1px solid #475569;
    border-radius: 4px;
  }

  .device-button {
    min-height: 36px;
    padding: 0.25rem 0.5rem;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: #cbd5e1;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .device-button.is-active {
    background: #475569;
    color: #ffffff;
  }

  .history-button {
    background: #334155;
    color: #f8fafc;
    border: 1px solid #475569;
    border-radius: 4px;
    padding: 0.4rem 0.8rem;
    font-weight: 500;
    font-size: 0.8125rem;
    min-height: 44px;
    min-width: 44px;
    cursor: pointer;
  }

  .history-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .editor-workspace {
    flex: 1;
    display: flex;
    overflow: hidden;
  }

  @media (max-width: 1024px) {
    .editor-app {
      height: auto;
      min-height: 100vh;
      overflow: visible;
    }

    .editor-topbar {
      height: auto;
      min-height: 56px;
      flex-wrap: wrap;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
    }

    .topbar-actions {
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .status-error {
      flex-basis: 100%;
    }

    .editor-workspace {
      flex-direction: column;
      overflow: visible;
    }
  }
</style>

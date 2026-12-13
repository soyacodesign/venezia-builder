<script lang="ts">
  import type { StorageAdapter } from '../../core/storage/adapter';
  import { EditorStore } from '../stores/editorStore.svelte';
  import SiteSettingsPanel from '../settings/SiteSettingsPanel.svelte';
  import Canvas from './Canvas.svelte';
  import BlockPalette from './BlockPalette.svelte';
  import PropertiesPanel from './PropertiesPanel.svelte';
  import { t } from '../i18n';
  import '../blocks/blocks.css';

  interface Props {
    adapter?: StorageAdapter;
    store?: EditorStore;
  }

  let { adapter, store = new EditorStore() }: Props = $props();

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

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
  <style bind:this={styleEl}></style>
</svelte:head>

<div class="editor-app">
  <header class="editor-topbar">
    <div class="topbar-branding">
      <span class="builder-logo">Venezia Builder</span>
    </div>
    <div class="topbar-actions">
      {#if store.lastError}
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
    <BlockPalette onadd={(type) => store.addBlock(type)} />
    <SiteSettingsPanel
      settings={store.settings}
      onchange={(updated) => store.updateSettings(updated)}
    />
    <Canvas
      blocks={store.blocks}
      onselect={(id) => store.selectBlock(id)}
      onpreviewreorder={(blocks) => store.previewReorderBlocks(blocks)}
      onreorder={(blocks) => store.reorderBlocks(blocks)}
    />
    <PropertiesPanel {store} />
  </div>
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

  .history-button {
    background: #334155;
    color: #f8fafc;
    border: 1px solid #475569;
    border-radius: 4px;
    padding: 0.4rem 0.8rem;
    font-weight: 500;
    font-size: 0.8125rem;
    min-height: 36px;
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
</style>

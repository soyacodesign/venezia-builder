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
  import TemplateGallery from '../templates/TemplateGallery.svelte';
  import SeoPanel from './SeoPanel.svelte';
  import VersionsPanel from './VersionsPanel.svelte';
  import InsertPicker from './InsertPicker.svelte';
  import {
    isVersionedStorageAdapter,
    type VersionedStorageAdapter,
  } from '../../core/storage/versionedAdapter';
  import '../blocks/blocks.css';

  interface Props {
    adapter?: StorageAdapter;
    store?: EditorStore;
    mediaAdapter?: MediaAdapter | undefined;
    autosave?: boolean;
  }

  let { adapter, store = new EditorStore(), mediaAdapter, autosave = true }: Props = $props();
  let mediaOpen = $state(false);
  let mediaCallback: ((asset: MediaAsset) => void) | null = null;
  let templatesOpen = $state(false);
  let seoOpen = $state(false);
  let versionsOpen = $state(false);
  let settingsOpen = $state(false);
  let previewMode = $state(false);
  let insertTarget = $state<{ parentId: string | null; index: number } | null>(null);
  const versionedAdapter = $derived<VersionedStorageAdapter | null>(
    adapter && isVersionedStorageAdapter(adapter) ? adapter : null,
  );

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

  $effect(() => {
    const changed = store.revision > 0;
    const currentAdapter = versionedAdapter;
    if (!autosave || !changed || !currentAdapter?.saveDraft || !store.isDirty) return;

    const timer = setTimeout(() => {
      void store.saveDraft(currentAdapter);
    }, 1500);
    return () => clearTimeout(timer);
  });

  async function handlePublish(): Promise<void> {
    if (!adapter) return;
    await store.publish(adapter);
  }

  async function handleSaveDraft(): Promise<void> {
    if (!versionedAdapter) return;
    await store.saveDraft(versionedAdapter);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (previewMode) {
      if (event.key === 'Escape') {
        event.preventDefault();
        previewMode = false;
      }
      return;
    }
    if (templatesOpen || seoOpen || versionsOpen || mediaOpen || insertTarget !== null) return;

    const target = event.target;
    const isEditable =
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if (isEditable) return;

    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (mod && key === 'z') {
      if (event.shiftKey) {
        event.preventDefault();
        store.redo();
      } else {
        event.preventDefault();
        store.undo();
      }
    } else if (mod && key === 'y') {
      event.preventDefault();
      store.redo();
    } else if (mod && key === 'd') {
      if (!store.selectedBlockId) return;
      event.preventDefault();
      store.duplicateBlock(store.selectedBlockId);
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && !mod && !event.altKey) {
      if (!store.selectedBlockId) return;
      event.preventDefault();
      store.removeBlock(store.selectedBlockId);
    } else if (event.key === 'Escape') {
      if (!store.selectedBlockId) return;
      event.preventDefault();
      store.selectBlock(null);
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} onfocusout={() => store.flushHistory()} />

<svelte:head>
  <style bind:this={styleEl}></style>
</svelte:head>

<div class="editor-app" class:is-preview={previewMode}>
  <a class="skip-link" href="#editor-canvas">{t('editor.skipToCanvas')}</a>
  <header class="editor-topbar">
    <div class="topbar-branding">
      <span class="builder-logo">Venezia Builder</span>
    </div>
    <div class="topbar-actions">
      {#if !previewMode}
        <button
          type="button"
          class="history-button"
          class:is-active={settingsOpen}
          aria-pressed={settingsOpen}
          onclick={() => (settingsOpen = !settingsOpen)}
        >
          {t('editor.siteSettings')}
        </button>
        <button type="button" class="history-button" onclick={() => (templatesOpen = true)}>
          {t('editor.templates')}
        </button>
        <button type="button" class="history-button" onclick={() => (seoOpen = true)}>
          {t('editor.seo')}
        </button>
        {#if versionedAdapter}
          <button type="button" class="history-button" onclick={() => (versionsOpen = true)}>
            {t('editor.versions')}
          </button>
        {/if}
      {/if}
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
      <button
        type="button"
        class="history-button"
        class:is-active={previewMode}
        aria-pressed={previewMode}
        onclick={() => (previewMode = !previewMode)}
      >
        {previewMode ? t('editor.exitPreview') : t('editor.preview')}
      </button>
      {#if !previewMode}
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
        {#if versionedAdapter?.saveDraft}
          <button
            type="button"
            class="history-button"
            disabled={store.isSaving || store.isAutosaving || !store.isDirty}
            onclick={handleSaveDraft}
          >
            {store.isAutosaving ? t('editor.saving') : t('editor.saveDraft')}
          </button>
        {/if}
        {#if adapter}
          <button
            type="button"
            class="save-button"
            disabled={store.isSaving}
            onclick={handlePublish}
          >
            {store.isSaving ? t('editor.saving') : t('editor.publish')}
          </button>
        {/if}
      {/if}
    </div>
  </header>

  <div class="editor-workspace">
    <div class="editor-side-slot" class:is-hidden={previewMode}>
      {#if !settingsOpen}
        <BlockPalette
          onadd={(type) => {
            const selected = store.selectedBlock;
            store.addBlock(type, selected?.type === 'container' ? selected.id : null);
          }}
        />
      {/if}
      <SiteSettingsPanel
        open={settingsOpen}
        settings={store.settings}
        onchange={(updated) => store.updateSettings(updated)}
      />
    </div>
    <Canvas
      blocks={store.blocks}
      selectedId={store.selectedBlockId}
      device={store.device}
      preview={previewMode}
      onselect={(id) => store.selectBlock(id)}
      onpreviewreorder={(blocks) => store.previewReorderBlocks(blocks)}
      onreorder={(blocks) => store.reorderBlocks(blocks)}
      onmove={(id, parentId, index) => store.moveBlock(id, parentId, index)}
      onmoveup={(id) => store.moveBlockUp(id)}
      onmovedown={(id) => store.moveBlockDown(id)}
      onduplicate={(id) => store.duplicateBlock(id)}
      onremove={(id) => store.removeBlock(id)}
      onrequestinsert={(parentId, index) => (insertTarget = { parentId, index })}
      oninsert={(type, parentId, index) => store.addBlock(type, parentId, index)}
    />
    <div class="editor-side-slot" class:is-hidden={previewMode}>
      <PropertiesPanel {store} />
    </div>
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

  <TemplateGallery
    open={templatesOpen}
    onclose={() => (templatesOpen = false)}
    onapply={(page) => store.applyTemplate(page)}
  />

  <SeoPanel
    open={seoOpen}
    seo={store.currentPage.seo}
    onclose={() => (seoOpen = false)}
    onchange={(patch) => store.updateSeo(patch)}
  />

  {#if versionedAdapter}
    <VersionsPanel
      open={versionsOpen}
      {store}
      adapter={versionedAdapter}
      onclose={() => (versionsOpen = false)}
    />
  {/if}

  <InsertPicker
    open={insertTarget !== null}
    parentId={insertTarget?.parentId ?? null}
    index={insertTarget?.index ?? 0}
    onclose={() => (insertTarget = null)}
    oninsert={(type, parentId, index) => {
      store.addBlock(type, parentId, index);
      insertTarget = null;
    }}
  />
</div>

<style>
  .editor-app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100%;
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

  .history-button.is-active {
    background: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
  }

  .editor-side-slot {
    display: contents;
  }

  .editor-side-slot.is-hidden {
    display: none;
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

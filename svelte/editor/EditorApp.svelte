<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { StorageAdapter } from '../../core/storage/adapter';
  import type { PageRepository } from '../../core/storage/pageRepository';
  import type { SiteTheme } from '../../core/theme/siteTheme';
  import { EditorStore } from '../stores/editorStore.svelte';
  import SiteSettingsPanel from '../settings/SiteSettingsPanel.svelte';
  import Canvas from './Canvas.svelte';
  import BlockPalette from './BlockPalette.svelte';
  import PropertiesPanel from './PropertiesPanel.svelte';
  import './editorTheme.css';
  import { t } from '../i18n';
  import { validationMessage } from '../i18n/validation';
  import { ChevronLeft, ChevronRight, Ellipsis, Layers, X } from '@lucide/svelte';
  import type { MediaAdapter, MediaAsset } from '../media/types';
  import MediaLibrary from '../media/MediaLibrary.svelte';
  import { setMediaPicker } from '../media/mediaContext';
  import TemplateGallery from '../templates/TemplateGallery.svelte';
  import PagePreview from '../preview/PagePreview.svelte';
  import SeoPanel from './SeoPanel.svelte';
  import VersionsPanel from './VersionsPanel.svelte';
  import PagesPanel from './PagesPanel.svelte';
  import InsertPicker from './InsertPicker.svelte';
  import NavigatorPanel from './NavigatorPanel.svelte';
  import {
    isVersionedStorageAdapter,
    type VersionedStorageAdapter,
  } from '../../core/storage/versionedAdapter';
  import '../blocks/blocks.css';

  interface Props {
    adapter?: StorageAdapter;
    repository?: PageRepository;
    pageId?: string;
    store?: EditorStore;
    mediaAdapter?: MediaAdapter | undefined;
    autosave?: boolean;
    previewUrl?: string | undefined;
    iframePreview?: boolean;
    siteTheme?: SiteTheme | null | undefined;
  }

  let {
    adapter,
    repository,
    pageId,
    store = new EditorStore(),
    mediaAdapter,
    autosave = true,
    previewUrl,
    iframePreview = true,
    siteTheme = null,
  }: Props = $props();

  $effect(() => {
    store.setSiteTheme(siteTheme ?? null);
  });
  let mediaOpen = $state(false);
  let mediaCallback: ((asset: MediaAsset) => void) | null = null;
  let templatesOpen = $state(false);
  let seoOpen = $state(false);
  let versionsOpen = $state(false);
  let pagesOpen = $state(false);
  let previewMode = $state(false);
  let structureOpen = $state(false);
  let moreOpen = $state(false);
  let topbarMoreEl: HTMLDivElement | undefined = $state();
  let moreButtonEl: HTMLButtonElement | undefined = $state();
  let insertTarget = $state<{ parentId: string | null; index: number } | null>(null);
  let panelMode = $state<'widgets' | 'properties' | 'settings' | 'navigator'>('widgets');
  let panelCollapsed = $state(false);
  let paletteSearchInput = $state<HTMLInputElement | null>(null);
  const versionedAdapter = $derived<VersionedStorageAdapter | null>(
    adapter && isVersionedStorageAdapter(adapter) ? adapter : null,
  );
  const validationDetails = $derived(
    Array.from(new Set(store.validationIssues.map((issue) => validationMessage(issue.code)))).join(
      ' · ',
    ),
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

  let initializedRepository: PageRepository | null = null;
  let initializedPageId: string | undefined;

  $effect(() => {
    const repo = repository;
    const wanted = pageId;
    if (!repo) return;
    if (initializedRepository === repo && initializedPageId === wanted) return;
    initializedRepository = repo;
    initializedPageId = wanted;
    untrack(() => {
      void store.initializeRepository(repo, wanted);
    });
  });

  $effect(() => {
    const changed = store.revision > 0;
    const currentAdapter = versionedAdapter;
    if (!autosave || !changed || !store.isDirty) return;

    if (repository) {
      if (!store.currentPageId) return;
      const repo = repository;
      const timer = setTimeout(() => {
        void store.saveRepositoryPage(repo);
      }, 1500);
      return () => clearTimeout(timer);
    }

    if (!currentAdapter?.saveDraft) return;
    const timer = setTimeout(() => {
      void store.saveDraft(currentAdapter);
    }, 1500);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!store.selectedBlockId && panelMode === 'properties') {
      panelMode = 'widgets';
    }
  });

  function handleSelectBlock(id: string): void {
    store.selectBlock(id);
    if (id) {
      panelMode = 'properties';
      panelCollapsed = false;
    }
  }

  async function handlePublish(): Promise<void> {
    if (repository) {
      await store.publishRepositoryPage(repository);
      return;
    }
    if (!adapter) return;
    await store.publish(adapter);
  }

  async function handleSaveDraft(): Promise<void> {
    if (repository) {
      await store.saveRepositoryPage(repository);
      return;
    }
    if (!versionedAdapter) return;
    await store.saveDraft(versionedAdapter);
  }

  function handleInsertPreset(widths: readonly number[]): void {
    const container = store.addBlock('container', null, 0);
    store.applyContainerPreset(container.id, widths);
    panelMode = 'properties';
    panelCollapsed = false;
  }

  function openWidgetSearch(): void {
    panelMode = 'widgets';
    panelCollapsed = false;
    void tick().then(() => paletteSearchInput?.focus());
  }

  function closeMoreMenu(restoreFocus = false): void {
    if (!moreOpen) return;
    moreOpen = false;
    if (restoreFocus) moreButtonEl?.focus();
  }

  function handleWindowClick(event: MouseEvent): void {
    if (!moreOpen) return;
    const target = event.target;
    if (topbarMoreEl && target instanceof Node && topbarMoreEl.contains(target)) return;
    closeMoreMenu();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (previewMode) {
      if (event.key === 'Escape') {
        event.preventDefault();
        previewMode = false;
      }
      return;
    }
    if (moreOpen && event.key === 'Escape') {
      event.preventDefault();
      closeMoreMenu(true);
      return;
    }
    if (templatesOpen || seoOpen || versionsOpen || mediaOpen || pagesOpen || insertTarget !== null)
      return;

    const target = event.target;
    const isEditable =
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if (isEditable) return;

    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (event.key === '/' && !mod && !event.altKey && !moreOpen && store.blocks.length === 0) {
      event.preventDefault();
      openWidgetSearch();
    } else if (mod && key === 'z') {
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

<svelte:window
  onkeydown={handleKeydown}
  onclick={handleWindowClick}
  onfocusout={() => store.flushHistory()}
/>

<svelte:head>
  <style bind:this={styleEl}></style>
</svelte:head>

<div class="editor-app" class:is-preview={previewMode}>
  {#if previewMode && iframePreview}
    <a class="skip-link" href="#editor-preview">{t('editor.skipToCanvas')}</a>
  {:else}
    <a class="skip-link" href="#editor-canvas">{t('editor.skipToCanvas')}</a>
  {/if}
  <header class="editor-topbar">
    <div class="topbar-branding">
      <span class="builder-logo">Venezia Builder</span>
    </div>
    <div class="topbar-actions">
      {#if !previewMode}
        <button
          type="button"
          class="history-button history-button--icon topbar-secondary"
          class:is-active={structureOpen}
          aria-pressed={structureOpen}
          aria-label={t('editor.structure')}
          title={t('editor.structure')}
          onclick={() => (structureOpen = !structureOpen)}
        >
          <Layers size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          class="history-button topbar-secondary"
          class:is-active={panelMode === 'settings' && !panelCollapsed}
          aria-pressed={panelMode === 'settings' && !panelCollapsed}
          onclick={() => {
            panelMode = 'settings';
            panelCollapsed = false;
          }}
        >
          {t('editor.siteSettings')}
        </button>
        <button
          type="button"
          class="history-button topbar-secondary"
          onclick={() => (templatesOpen = true)}
        >
          {t('editor.templates')}
        </button>
        <button
          type="button"
          class="history-button topbar-secondary"
          onclick={() => (seoOpen = true)}
        >
          {t('editor.seo')}
        </button>
        {#if repository}
          <button
            type="button"
            class="history-button topbar-secondary"
            onclick={() => (pagesOpen = true)}
          >
            {t('editor.pages')}
          </button>
        {/if}
        {#if versionedAdapter || (repository && store.currentPageId)}
          <button
            type="button"
            class="history-button topbar-secondary"
            onclick={() => (versionsOpen = true)}
          >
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
          <span class="status-error" role="alert" title={validationDetails}>
            {t('validation.summary', { count: store.validationIssues.length })} ·
            {validationDetails}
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
        {#if repository || versionedAdapter?.saveDraft}
          <button
            type="button"
            class="history-button topbar-secondary"
            disabled={store.isSaving ||
              store.isAutosaving ||
              !store.isDirty ||
              (repository !== undefined && !store.currentPageId)}
            onclick={handleSaveDraft}
          >
            {store.isAutosaving ? t('editor.saving') : t('editor.saveDraft')}
          </button>
        {/if}
        {#if adapter || repository}
          <button
            type="button"
            class="save-button"
            disabled={store.isSaving || (repository !== undefined && !store.currentPageId)}
            onclick={handlePublish}
          >
            {store.isSaving ? t('editor.saving') : t('editor.publish')}
          </button>
        {/if}
        <div class="topbar-more" bind:this={topbarMoreEl}>
          <button
            bind:this={moreButtonEl}
            type="button"
            class="history-button history-button--icon"
            aria-label={t('editor.moreActions')}
            title={t('editor.moreActions')}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onclick={() => (moreOpen = !moreOpen)}
          >
            <Ellipsis size={18} aria-hidden="true" />
          </button>
          {#if moreOpen}
            <div class="topbar-more__menu" role="menu" aria-label={t('editor.moreActions')}>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                onclick={() => {
                  closeMoreMenu();
                  structureOpen = !structureOpen;
                }}
              >
                <Layers size={16} aria-hidden="true" />
                {t('editor.structure')}
              </button>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                onclick={() => {
                  closeMoreMenu();
                  panelMode = 'settings';
                  panelCollapsed = false;
                }}
              >
                {t('editor.siteSettings')}
              </button>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                onclick={() => {
                  closeMoreMenu();
                  templatesOpen = true;
                }}
              >
                {t('editor.templates')}
              </button>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                onclick={() => {
                  closeMoreMenu();
                  seoOpen = true;
                }}
              >
                {t('editor.seo')}
              </button>
              {#if repository}
                <button
                  type="button"
                  role="menuitem"
                  class="topbar-more__item"
                  onclick={() => {
                    closeMoreMenu();
                    pagesOpen = true;
                  }}
                >
                  {t('editor.pages')}
                </button>
              {/if}
              {#if versionedAdapter || (repository && store.currentPageId)}
                <button
                  type="button"
                  role="menuitem"
                  class="topbar-more__item"
                  onclick={() => {
                    closeMoreMenu();
                    versionsOpen = true;
                  }}
                >
                  {t('editor.versions')}
                </button>
              {/if}
              <div class="topbar-more__divider"></div>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                disabled={!store.canUndo}
                onclick={() => {
                  closeMoreMenu();
                  store.undo();
                }}
              >
                {t('editor.undo')}
              </button>
              <button
                type="button"
                role="menuitem"
                class="topbar-more__item"
                disabled={!store.canRedo}
                onclick={() => {
                  closeMoreMenu();
                  store.redo();
                }}
              >
                {t('editor.redo')}
              </button>
              {#if repository || versionedAdapter?.saveDraft}
                <button
                  type="button"
                  role="menuitem"
                  class="topbar-more__item"
                  disabled={store.isSaving ||
                    store.isAutosaving ||
                    !store.isDirty ||
                    (repository !== undefined && !store.currentPageId)}
                  onclick={() => {
                    closeMoreMenu();
                    void handleSaveDraft();
                  }}
                >
                  {store.isAutosaving ? t('editor.saving') : t('editor.saveDraft')}
                </button>
              {/if}
              <div class="topbar-more__device" role="group" aria-label={t('editor.device.label')}>
                {#each ['desktop', 'tablet', 'mobile'] as const as device (device)}
                  <button
                    type="button"
                    role="menuitem"
                    class="topbar-more__item topbar-more__device-btn"
                    class:is-active={store.device === device}
                    onclick={() => {
                      closeMoreMenu();
                      store.setDevice(device);
                    }}
                  >
                    {t(`editor.device.${device}`)}
                  </button>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </header>

  <div class="editor-workspace">
    <div class="editor-side-slot" class:is-hidden={previewMode}>
      <aside
        class="editor-side-panel"
        class:is-collapsed={panelCollapsed}
        aria-label={t('editor.panelLabel')}
      >
        {#if panelCollapsed}
          <button
            type="button"
            class="editor-panel-rail"
            aria-label={t('editor.expandPanel')}
            title={t('editor.expandPanel')}
            onclick={() => (panelCollapsed = false)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        {/if}
        <div
          class="editor-panel-tabs"
          role="group"
          aria-label={t('editor.panelLabel')}
          hidden={panelCollapsed}
        >
          <button
            type="button"
            class="editor-panel-tab"
            class:is-active={panelMode === 'widgets'}
            aria-pressed={panelMode === 'widgets'}
            onclick={() => (panelMode = 'widgets')}
          >
            {t('blockPalette.title')}
          </button>
          <button
            type="button"
            class="editor-panel-tab"
            class:is-active={panelMode === 'properties'}
            aria-pressed={panelMode === 'properties'}
            disabled={!store.selectedBlockId}
            onclick={() => (panelMode = 'properties')}
          >
            {t('editor.panelBlock')}
          </button>
          <button
            type="button"
            class="editor-panel-tab"
            class:is-active={panelMode === 'settings'}
            aria-pressed={panelMode === 'settings'}
            onclick={() => (panelMode = 'settings')}
          >
            {t('editor.panelSite')}
          </button>
          <button
            type="button"
            class="editor-panel-tab"
            class:is-active={panelMode === 'navigator'}
            aria-pressed={panelMode === 'navigator'}
            onclick={() => (panelMode = 'navigator')}
          >
            {t('editor.panelLayers')}
          </button>
          <button
            type="button"
            class="editor-panel-collapse"
            aria-label={t('editor.collapsePanel')}
            title={t('editor.collapsePanel')}
            onclick={() => (panelCollapsed = true)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        </div>
        <div class="editor-panel-content" hidden={panelCollapsed}>
          <div class="editor-panel-pane" hidden={panelMode !== 'widgets'}>
            <BlockPalette
              bind:searchInput={paletteSearchInput}
              onadd={(type) => {
                const selected = store.selectedBlock;
                store.addBlock(type, selected?.type === 'container' ? selected.id : null);
                panelMode = 'properties';
                panelCollapsed = false;
              }}
            />
          </div>
          <div class="editor-panel-pane" hidden={panelMode !== 'properties'}>
            <PropertiesPanel {store} />
          </div>
          <div class="editor-panel-pane" hidden={panelMode !== 'settings'}>
            <SiteSettingsPanel
              open={panelMode === 'settings'}
              settings={store.settings}
              onchange={(updated) => store.updateSettings(updated)}
              onsave={repository || adapter
                ? handlePublish
                : versionedAdapter?.saveDraft
                  ? handleSaveDraft
                  : undefined}
            />
          </div>
          <div class="editor-panel-pane" hidden={panelMode !== 'navigator'}>
            <NavigatorPanel {store} />
          </div>
        </div>
      </aside>
    </div>
    {#if previewMode && iframePreview}
      <PagePreview page={store.currentPage} device={store.device} {previewUrl} {siteTheme} />
    {:else}
      <Canvas
        blocks={store.blocks}
        selectedId={store.selectedBlockId}
        device={store.device}
        preview={previewMode}
        onselect={handleSelectBlock}
        onreorder={(blocks) => store.reorderBlocks(blocks)}
        onmove={(id, parentId, index) => store.moveBlock(id, parentId, index)}
        onmoveup={(id) => store.moveBlockUp(id)}
        onmovedown={(id) => store.moveBlockDown(id)}
        onduplicate={(id) => store.duplicateBlock(id)}
        onremove={(id) => store.removeBlock(id)}
        onrequestinsert={(parentId, index) => (insertTarget = { parentId, index })}
        oninsert={(type, parentId, index) => {
          store.addBlock(type, parentId, index);
          panelMode = 'properties';
          panelCollapsed = false;
        }}
        oninsertpreset={(widths) => handleInsertPreset(widths)}
        onopentemplates={() => (templatesOpen = true)}
        onquickinsert={openWidgetSearch}
        onupdatecontent={(id, patch) => store.updateBlockContent(id, patch)}
        onapplycontainerpreset={(id, widths) => store.applyContainerPreset(id, widths)}
        onaddchildcontainer={(id) => store.addChildContainer(id)}
      />
    {/if}
    {#if structureOpen && !previewMode}
      <aside class="structure-panel" aria-label={t('structure.title')}>
        <header class="structure-panel__header">
          <h2>{t('structure.title')}</h2>
          <button
            type="button"
            class="structure-panel__close"
            aria-label={t('structure.close')}
            title={t('structure.close')}
            onclick={() => (structureOpen = false)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <NavigatorPanel {store} showHeader={false} />
      </aside>
    {/if}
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
    currentPage={store.currentPage}
    {siteTheme}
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
  {:else if repository && store.currentPageId}
    <VersionsPanel
      open={versionsOpen}
      {store}
      {repository}
      pageId={store.currentPageId}
      onclose={() => (versionsOpen = false)}
    />
  {/if}

  {#if repository}
    <PagesPanel open={pagesOpen} {store} {repository} onclose={() => (pagesOpen = false)} />
  {/if}

  <InsertPicker
    open={insertTarget !== null}
    parentId={insertTarget?.parentId ?? null}
    index={insertTarget?.index ?? 0}
    onclose={() => (insertTarget = null)}
    oninsert={(type, parentId, index) => {
      store.addBlock(type, parentId, index);
      insertTarget = null;
      panelMode = 'properties';
      panelCollapsed = false;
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
    font-family: var(--vz-editor-font-ui);
    font-size: var(--vz-editor-font-size-md);
    line-height: var(--vz-editor-line-body);
  }

  .editor-app :global(:where(button, a, input, select, textarea, [tabindex]):focus-visible) {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 2px;
  }

  .skip-link {
    position: absolute;
    top: -100px;
    left: 0.5rem;
    z-index: 100;
    padding: 0.5rem 1rem;
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    border-radius: 0 0 var(--vz-editor-radius-sm) var(--vz-editor-radius-sm);
    font-weight: 500;
    text-decoration: none;
  }

  .skip-link:focus {
    top: 0;
  }

  .editor-topbar {
    position: relative;
    height: var(--vz-editor-topbar-height);
    background: var(--vz-editor-bg-topbar);
    color: var(--vz-editor-text-primary);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0 1rem;
    border-bottom: 1px solid var(--vz-editor-divider);
    flex-shrink: 0;
  }

  .builder-logo {
    font-weight: 700;
    font-size: var(--vz-editor-font-size-lg);
    letter-spacing: 0.01em;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .topbar-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }

  .status-error {
    display: -webkit-box;
    max-width: 300px;
    min-width: 0;
    overflow: hidden;
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-xs);
    line-height: 1.25;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .save-button {
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    padding: 0 1rem;
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
    font-weight: 500;
    line-height: var(--vz-editor-line-button);
    min-height: var(--vz-editor-control-height);
    cursor: pointer;
  }

  .save-button:hover:not(:disabled) {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .save-button:active:not(:disabled) {
    background: var(--vz-editor-primary-active);
    border-color: var(--vz-editor-primary-active);
  }

  .save-button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .device-switcher {
    display: inline-flex;
    gap: 0.125rem;
    padding: 0.125rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-panel);
  }

  .device-button {
    min-height: var(--vz-editor-control-height);
    padding: 0 0.5rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    cursor: pointer;
  }

  .device-button:hover:not(.is-active) {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .device-button.is-active {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .history-button {
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    padding: 0 0.75rem;
    font: inherit;
    font-weight: 500;
    font-size: var(--vz-editor-font-size-sm);
    line-height: var(--vz-editor-line-button);
    min-height: var(--vz-editor-control-height);
    min-width: var(--vz-editor-control-height);
    cursor: pointer;
  }

  .history-button:hover:not(:disabled):not(.is-active) {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .history-button:disabled {
    background: var(--vz-editor-bg-disabled);
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .history-button.is-active {
    background: var(--vz-editor-bg-selected);
    border-color: var(--vz-editor-border-strong);
    color: var(--vz-editor-text-primary);
  }

  .editor-side-slot {
    display: contents;
  }

  .editor-side-slot.is-hidden {
    display: none;
  }

  .editor-side-panel {
    display: flex;
    flex-direction: column;
    width: var(--vz-editor-panel-width);
    flex-shrink: 0;
    min-height: 0;
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    border-right: 1px solid var(--vz-editor-divider);
    overflow: hidden;
  }

  .editor-side-panel.is-collapsed {
    width: var(--vz-editor-rail-width);
    align-items: center;
    padding-top: 0.25rem;
  }

  .editor-panel-rail,
  .editor-panel-collapse {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--vz-editor-rail-width);
    min-width: var(--vz-editor-rail-width);
    min-height: var(--vz-editor-control-height);
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .editor-panel-rail:hover,
  .editor-panel-collapse:hover {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .editor-panel-tabs {
    display: flex;
    align-items: stretch;
    gap: 0.125rem;
    padding: 0 0.25rem;
    border-bottom: 1px solid var(--vz-editor-divider);
    background: var(--vz-editor-bg-panel);
    flex-shrink: 0;
  }

  .editor-panel-tabs[hidden],
  .editor-panel-content[hidden],
  .editor-panel-pane[hidden] {
    display: none;
  }

  .editor-panel-tab {
    flex: 1;
    min-height: var(--vz-editor-control-height);
    padding: 0.25rem 0.375rem;
    border: none;
    border-radius: 0;
    background: transparent;
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .editor-panel-tab:hover:not(:disabled):not(.is-active) {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .editor-panel-tab.is-active {
    background: transparent;
    color: var(--vz-editor-text-primary);
    box-shadow: inset 0 -2px 0 var(--vz-editor-primary);
    font-weight: 600;
  }

  .editor-panel-tab:disabled {
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .editor-panel-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .editor-panel-pane {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .editor-side-panel :global(.block-palette),
  .editor-side-panel :global(.properties-panel),
  .editor-side-panel :global(.settings-panel) {
    flex: 1;
    width: 100%;
    max-width: none;
    min-width: 0;
    min-height: 0;
    border-right: none;
    border-left: none;
  }

  .editor-workspace {
    position: relative;
    flex: 1;
    display: flex;
    overflow: hidden;
  }

  .history-button--icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.4rem;
  }

  .topbar-more {
    display: none;
    position: relative;
    flex-shrink: 0;
  }

  .topbar-more__menu {
    position: absolute;
    top: calc(100% + 0.35rem);
    right: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 210px;
    padding: 0.3rem;
    border: 1px solid var(--vz-editor-border-strong);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
  }

  .topbar-more__item {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.45rem;
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.55rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    text-align: left;
    cursor: pointer;
  }

  .topbar-more__item:hover:not(:disabled) {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .topbar-more__item:disabled {
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  .topbar-more__item.is-active {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-accent-fg);
  }

  .topbar-more__divider {
    height: 1px;
    margin: 0.2rem 0.15rem;
    background: var(--vz-editor-divider);
  }

  .topbar-more__device {
    display: none;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.2rem;
  }

  .topbar-more__device-btn {
    justify-content: center;
    padding: 0 0.25rem;
    border: 1px solid var(--vz-editor-divider);
  }

  .topbar-more__device-btn.is-active {
    background: var(--vz-editor-bg-selected);
    border-color: var(--vz-editor-border-strong);
    color: var(--vz-editor-text-primary);
  }

  .structure-panel {
    position: absolute;
    top: 1rem;
    right: 1rem;
    z-index: 20;
    display: flex;
    flex-direction: column;
    width: min(280px, calc(100% - 2rem));
    max-height: calc(100% - 2rem);
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    overflow: hidden;
  }

  .structure-panel__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--vz-editor-divider);
    background: var(--vz-editor-bg-topbar);
    flex-shrink: 0;
  }

  .structure-panel__header h2 {
    margin: 0;
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 700;
  }

  .structure-panel__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .structure-panel__close:hover {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .structure-panel :global(.navigator) {
    max-height: 60vh;
  }

  @media (max-width: 1120px) {
    .topbar-secondary {
      display: none !important;
    }

    .topbar-more {
      display: block;
    }

    .editor-topbar:has(.status-error) {
      height: auto;
      min-height: var(--vz-editor-topbar-height);
      padding-top: 0.25rem;
      padding-bottom: 0.25rem;
    }

    .editor-topbar:has(.status-error) .topbar-actions {
      flex-wrap: wrap;
      min-width: 0;
    }

    .editor-topbar:has(.status-error) .status-error {
      flex-basis: 100%;
      max-width: none;
      padding: 0 0.15rem 0.15rem;
    }
  }

  @media (max-width: 1024px) {
    .editor-app {
      height: auto;
      min-height: 100vh;
      overflow: visible;
    }

    .editor-topbar {
      padding: 0 0.75rem;
      gap: 0.5rem;
    }

    .topbar-actions {
      gap: 0.4rem;
    }

    .editor-workspace {
      flex-direction: column;
      overflow: visible;
    }

    .editor-side-panel {
      width: 100%;
      max-height: 55vh;
      border-right: none;
      border-bottom: 1px solid var(--vz-editor-divider);
    }

    .editor-side-panel.is-collapsed {
      width: 100%;
      max-height: none;
    }
  }

  @media (max-width: 782px) {
    .builder-logo {
      display: none;
    }

    .editor-topbar {
      padding: 0 0.6rem;
      gap: 0.35rem;
    }

    .topbar-actions {
      gap: 0.3rem;
    }

    .device-button {
      padding: 0 0.35rem;
      font-size: 11px;
    }

    .history-button {
      padding: 0 0.55rem;
      font-size: 12px;
    }

    .history-button--icon {
      padding: 0;
      min-width: var(--vz-editor-control-height);
    }

    .save-button {
      padding: 0 0.65rem;
      font-size: 12px;
    }
  }

  @media (max-width: 700px) {
    .device-switcher {
      display: none;
    }

    .editor-app.is-preview .device-switcher {
      display: inline-flex;
    }

    .topbar-more__device {
      display: grid;
    }
  }
</style>

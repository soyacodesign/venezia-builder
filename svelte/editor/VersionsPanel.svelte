<script lang="ts">
  import type { EditorStore } from '../stores/editorStore.svelte';
  import {
    MAX_VERSION_LABEL_LENGTH,
    type VersionedStorageAdapter,
  } from '../../core/storage/versionedAdapter';
  import {
    isVersionedPageRepository,
    type PageRepository,
  } from '../../core/storage/pageRepository';
  import type { PageBlockDiff, PageDiff } from '../../core/history/pageDiff';
  import { flattenBlocks } from '../../core/page/flattenBlocks';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { getLocale, t } from '../i18n';
  import { translateBlockLabel, translatePropertyLabel } from '../i18n/schemaLabels';

  interface Props {
    open: boolean;
    store: EditorStore;
    adapter?: VersionedStorageAdapter;
    repository?: PageRepository;
    pageId?: string;
    onclose: () => void;
  }

  let { open, store, adapter, repository, pageId, onclose }: Props = $props();
  const uid = $props.id();
  const versionedRepository = $derived(
    repository && isVersionedPageRepository(repository) ? repository : null,
  );
  const hasRepositoryContext = $derived(Boolean(repository && pageId));
  const canCompare = $derived(hasRepositoryContext || Boolean(adapter?.loadVersion));
  const canLoadDraft = $derived(
    Boolean(versionedRepository?.loadDraft) || Boolean(adapter?.loadDraft),
  );
  const canDiscardDraft = $derived(Boolean(versionedRepository?.discardDraft));
  const canRename = $derived(
    Boolean(versionedRepository?.renameVersion) || Boolean(adapter?.renameVersion),
  );
  const canDelete = $derived(
    Boolean(versionedRepository?.deleteVersion) || Boolean(adapter?.deleteVersion),
  );
  const dialogTitle = $derived(
    hasRepositoryContext ? t('versions.pageTitle') : t('versions.title'),
  );
  let draftExists = $state(false);
  let compareId = $state<string | null>(null);
  let compareDiff = $state<PageDiff | null>(null);
  let compareError = $state<string | null>(null);
  let isComparing = $state(false);
  let editingId = $state<string | null>(null);
  let labelDraft = $state('');
  let renameError = $state<string | null>(null);
  let isRenaming = $state(false);
  let confirmingDiscard = $state(false);
  let discardingDraft = $state(false);
  let discardError = $state<string | null>(null);
  const currentBlockCount = $derived(flattenBlocks(store.currentPage.blocks).length);

  $effect(() => {
    if (!open) return;
    confirmingDiscard = false;
    discardError = null;
    if (repository && pageId) {
      void store.loadRepositoryVersions(repository, pageId);
    } else if (adapter) {
      void store.loadVersions(adapter);
    }
    void refreshDraft();
  });

  async function refreshDraft(): Promise<void> {
    try {
      if (versionedRepository?.loadDraft && pageId) {
        draftExists = (await versionedRepository.loadDraft(pageId)) !== null;
        return;
      }
      if (!adapter?.loadDraft) {
        draftExists = false;
        return;
      }
      draftExists = (await adapter.loadDraft()) !== null;
    } catch {
      draftExists = false;
    }
  }

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(getLocale(), {
        dateStyle: 'medium',
        timeStyle: 'medium',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function clearCompare(): void {
    compareId = null;
    compareDiff = null;
    compareError = null;
    isComparing = false;
  }

  async function toggleCompare(id: string): Promise<void> {
    if (compareId === id) {
      clearCompare();
      return;
    }
    compareId = id;
    compareDiff = null;
    compareError = null;
    isComparing = true;
    const diff =
      repository && pageId
        ? await store.compareRepositoryVersion(repository, pageId, id)
        : adapter
          ? await store.compareVersion(adapter, id)
          : null;
    if (compareId !== id) return;
    if (diff) {
      compareDiff = diff;
    } else {
      compareError = t('versions.compareError');
    }
    isComparing = false;
  }

  function kindLabel(kind: PageBlockDiff['kind']): string {
    switch (kind) {
      case 'added':
        return t('versions.diffKind.added');
      case 'removed':
        return t('versions.diffKind.removed');
      case 'modified':
        return t('versions.diffKind.modified');
      case 'moved':
        return t('versions.diffKind.moved');
    }
  }

  function areaLabel(area: PageBlockDiff['areas'][number]): string {
    switch (area) {
      case 'type':
        return t('versions.diffArea.type');
      case 'content':
        return t('versions.diffArea.content');
      case 'styles':
        return t('versions.diffArea.styles');
      case 'responsive':
        return t('versions.diffArea.responsive');
      case 'advanced':
        return t('versions.diffArea.advanced');
      case 'order':
        return t('versions.diffArea.order');
    }
  }

  function blockLabel(type: string): string {
    return translateBlockLabel(getBlockSchema(type)?.label ?? type);
  }

  function contentFieldLabel(type: string, field: string): string {
    const property = getBlockSchema(type)?.properties.find((candidate) => candidate.name === field);
    return translatePropertyLabel(property?.label ?? field);
  }

  function detailLabels(item: PageBlockDiff): string[] {
    const labels: string[] = [];
    for (const area of item.areas) {
      if (area === 'content' && item.contentFields.length > 0) {
        labels.push(
          t('versions.diffContentFields', {
            fields: item.contentFields
              .map((field) => contentFieldLabel(item.type, field))
              .join(', '),
          }),
        );
      } else {
        labels.push(areaLabel(area));
      }
    }
    return labels;
  }

  function resetRename(): void {
    editingId = null;
    labelDraft = '';
    renameError = null;
    isRenaming = false;
  }

  function startRename(id: string, label: string | undefined): void {
    editingId = id;
    labelDraft = label ?? '';
    renameError = null;
    isRenaming = false;
  }

  function cancelRename(): void {
    resetRename();
  }

  async function submitRename(id: string): Promise<void> {
    if (isRenaming) return;
    isRenaming = true;
    renameError = null;
    const label = labelDraft;
    const success =
      versionedRepository && pageId
        ? await store.renameRepositoryVersion(versionedRepository, pageId, id, label)
        : adapter
          ? await store.renameVersion(adapter, id, label)
          : false;
    if (editingId !== id) return;
    isRenaming = false;
    if (success) {
      editingId = null;
      labelDraft = '';
      renameError = null;
    } else {
      renameError = t('versions.renameError');
    }
  }

  function closePanel(): void {
    clearCompare();
    resetRename();
    confirmingDiscard = false;
    discardError = null;
    onclose();
  }

  async function openDraft(): Promise<void> {
    if (repository && pageId) {
      if (await store.loadRepositoryDraft(repository, pageId)) closePanel();
      return;
    }
    if (!adapter) return;
    if (await store.loadDraft(adapter)) closePanel();
  }

  async function discardDraft(): Promise<void> {
    if (discardingDraft) return;
    if (!confirmingDiscard) {
      confirmingDiscard = true;
      discardError = null;
      return;
    }
    if (!versionedRepository || !pageId) return;
    discardingDraft = true;
    discardError = null;
    const ok = await store.discardRepositoryDraft(versionedRepository, pageId);
    discardingDraft = false;
    confirmingDiscard = false;
    if (!ok) {
      discardError = t('versions.discardDraftError');
      return;
    }
    clearCompare();
    await refreshDraft();
  }

  async function restore(id: string): Promise<void> {
    const success =
      repository && pageId
        ? await store.restoreRepositoryVersion(repository, pageId, id)
        : adapter
          ? await store.restoreVersion(adapter, id)
          : false;
    if (success) closePanel();
  }

  async function removeVersion(id: string): Promise<void> {
    if (compareId === id) clearCompare();
    if (editingId === id) resetRename();
    if (versionedRepository && pageId) {
      await store.deleteRepositoryVersion(versionedRepository, pageId, id);
    } else if (adapter) {
      await store.deleteVersion(adapter, id);
    }
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') closePanel();
  }}
/>

{#if open}
  <div class="versions-layer">
    <button
      type="button"
      class="versions-backdrop"
      aria-label={t('versions.close')}
      onclick={closePanel}
    ></button>
    <div class="versions-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="versions-header">
        <h2 id={`${uid}-title`}>{dialogTitle}</h2>
        <button
          type="button"
          class="versions-close"
          aria-label={t('versions.close')}
          onclick={closePanel}
        >
          ×
        </button>
      </header>

      {#if canLoadDraft && draftExists}
        <section class="versions-draft">
          <div>
            <h3>{t('versions.draft')}</h3>
            <p>{t('versions.draftHint')}</p>
            {#if store.lastAutosavedAt}
              <p class="versions-meta">
                {t('versions.autosavedAt', { date: formatDate(store.lastAutosavedAt) })}
              </p>
            {/if}
            {#if discardError}
              <p class="versions-draft-error" role="alert">{discardError}</p>
            {/if}
          </div>
          <div class="versions-draft-actions">
            <button type="button" class="versions-secondary" onclick={openDraft}>
              {t('versions.openDraft')}
            </button>
            {#if canDiscardDraft}
              <button
                type="button"
                class="versions-danger-text"
                class:is-confirming={confirmingDiscard}
                disabled={discardingDraft}
                onclick={discardDraft}
              >
                {confirmingDiscard ? t('versions.discardDraftConfirm') : t('versions.discardDraft')}
              </button>
            {/if}
          </div>
        </section>
      {/if}

      <h3 class="versions-subtitle">{t('versions.published')}</h3>
      <p class="versions-current">
        {t('versions.currentBlocks', { count: currentBlockCount })}
      </p>

      {#if store.isLoadingVersions}
        <p class="versions-empty">{t('versions.loading')}</p>
      {:else if store.versions.length === 0}
        <p class="versions-empty">{t('versions.empty')}</p>
      {:else}
        <ul class="versions-list">
          {#each store.versions as version, index (version.id)}
            <li class="versions-item">
              <div class="versions-item-main">
                <div>
                  {#if version.label}
                    <p class="versions-label">{version.label}</p>
                  {/if}
                  <p class="versions-date">{formatDate(version.createdAt)}</p>
                  <p class="versions-status">{t('versions.statusPublished')}</p>
                  {#if version.blockCount !== undefined}
                    <p class="versions-status">
                      {t('versions.blocks', { count: version.blockCount })}
                    </p>
                  {/if}
                </div>
                <div class="versions-actions">
                  {#if canCompare}
                    <button
                      type="button"
                      class="versions-secondary"
                      aria-expanded={compareId === version.id}
                      aria-controls={`${uid}-diff-${index}`}
                      onclick={() => toggleCompare(version.id)}
                    >
                      {compareId === version.id ? t('versions.hideDiff') : t('versions.compare')}
                    </button>
                  {/if}
                  {#if canRename}
                    <button
                      type="button"
                      class="versions-secondary"
                      aria-label={t('versions.renameVersion', {
                        date: formatDate(version.createdAt),
                      })}
                      title={t('versions.renameVersion', { date: formatDate(version.createdAt) })}
                      disabled={isRenaming && editingId === version.id}
                      onclick={() => startRename(version.id, version.label)}
                    >
                      {t('versions.rename')}
                    </button>
                  {/if}
                  <button
                    type="button"
                    class="versions-secondary"
                    onclick={() => restore(version.id)}
                  >
                    {t('versions.restore')}
                  </button>
                  {#if canDelete}
                    <button
                      type="button"
                      class="versions-danger"
                      aria-label={t('versions.delete', { date: formatDate(version.createdAt) })}
                      title={t('versions.delete', { date: formatDate(version.createdAt) })}
                      onclick={() => removeVersion(version.id)}
                    >
                      ×
                    </button>
                  {/if}
                </div>
              </div>

              {#if editingId === version.id}
                <form
                  class="versions-rename"
                  onsubmit={(event) => {
                    event.preventDefault();
                    void submitRename(version.id);
                  }}
                >
                  <input
                    type="text"
                    class="versions-rename-input"
                    aria-label={t('versions.labelInput')}
                    placeholder={t('versions.labelPlaceholder')}
                    maxlength={MAX_VERSION_LABEL_LENGTH}
                    bind:value={labelDraft}
                    disabled={isRenaming}
                  />
                  <div class="versions-rename-actions">
                    <button type="submit" class="versions-primary" disabled={isRenaming}>
                      {t('versions.saveLabel')}
                    </button>
                    <button
                      type="button"
                      class="versions-secondary"
                      disabled={isRenaming}
                      onclick={cancelRename}
                    >
                      {t('versions.cancelLabel')}
                    </button>
                  </div>
                  {#if renameError}
                    <p class="versions-rename-error" role="alert">{renameError}</p>
                  {/if}
                </form>
              {/if}

              {#if compareId === version.id}
                <div class="versions-diff" id={`${uid}-diff-${index}`} aria-live="polite">
                  <p class="versions-diff-against">
                    {t('versions.diffAgainst', {
                      version: version.label || formatDate(version.createdAt),
                    })}
                  </p>
                  {#if isComparing}
                    <p class="versions-diff-status">{t('versions.comparing')}</p>
                  {:else if compareError}
                    <p class="versions-diff-error" role="alert">{compareError}</p>
                  {:else if compareDiff}
                    {#if !compareDiff.hasChanges}
                      <p class="versions-diff-empty">{t('versions.noChanges')}</p>
                    {:else}
                      <div class="versions-diff-summary">
                        {#if compareDiff.added > 0}
                          <span class="versions-diff-chip versions-diff-chip--added">
                            {t('versions.diffAdded', { count: compareDiff.added })}
                          </span>
                        {/if}
                        {#if compareDiff.removed > 0}
                          <span class="versions-diff-chip versions-diff-chip--removed">
                            {t('versions.diffRemoved', { count: compareDiff.removed })}
                          </span>
                        {/if}
                        {#if compareDiff.modified > 0}
                          <span class="versions-diff-chip versions-diff-chip--modified">
                            {t('versions.diffModified', { count: compareDiff.modified })}
                          </span>
                        {/if}
                        {#if compareDiff.moved > 0}
                          <span class="versions-diff-chip versions-diff-chip--moved">
                            {t('versions.diffMoved', { count: compareDiff.moved })}
                          </span>
                        {/if}
                      </div>

                      {#if compareDiff.blocks.length > 0}
                        <ul class="versions-diff-list">
                          {#each compareDiff.blocks as item (item.id + ':' + item.kind)}
                            {@const details = detailLabels(item)}
                            <li class={`versions-diff-item versions-diff-item--${item.kind}`}>
                              <div class="versions-diff-item-head">
                                <span class={`versions-diff-kind versions-diff-kind--${item.kind}`}>
                                  {kindLabel(item.kind)}
                                </span>
                                <span class="versions-diff-block">{blockLabel(item.type)}</span>
                                <code class="versions-diff-id">#{item.id}</code>
                              </div>
                              {#if details.length > 0}
                                <p class="versions-diff-details">{details.join(' · ')}</p>
                              {/if}
                            </li>
                          {/each}
                        </ul>
                      {/if}

                      {#if compareDiff.seoChanged || compareDiff.settingsChanged}
                        <p class="versions-diff-extra">
                          {#if compareDiff.seoChanged}
                            <span class="versions-diff-chip">{t('versions.diffSeo')}</span>
                          {/if}
                          {#if compareDiff.settingsChanged}
                            <span class="versions-diff-chip">{t('versions.diffSettings')}</span>
                          {/if}
                        </p>
                      {/if}
                    {/if}
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}

      <p class="versions-note">{t('versions.note')}</p>
    </div>
  </div>
{/if}

<style>
  .versions-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .versions-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .versions-dialog {
    position: relative;
    width: min(640px, 100%);
    max-height: min(760px, 90vh);
    overflow-y: auto;
    padding: 1.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    color-scheme: dark;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .versions-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .versions-header h2 {
    margin: 0;
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .versions-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .versions-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .versions-draft {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem;
    margin-bottom: 1rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .versions-draft h3,
  .versions-subtitle {
    margin: 0 0 0.25rem;
    font-size: var(--vz-editor-font-size-md);
  }

  .versions-draft p {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
  }

  .versions-meta {
    margin-top: 0.25rem !important;
    color: var(--vz-editor-text-tertiary) !important;
  }

  .versions-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .versions-item {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .versions-item-main {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .versions-label {
    margin: 0 0 0.125rem;
    color: var(--vz-editor-text-primary);
    font-size: 0.9375rem;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .versions-date {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-md);
    font-weight: 600;
  }

  .versions-status {
    margin: 0.125rem 0 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
  }

  .versions-current {
    margin: 0 0 0.75rem;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
  }

  .versions-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.375rem;
    flex-shrink: 0;
  }

  .versions-danger {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    font-size: 1.125rem;
    cursor: pointer;
  }

  .versions-danger:hover {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .versions-danger-text {
    min-height: 44px;
    padding: 0.375rem 0.75rem;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .versions-danger-text:hover {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .versions-danger-text.is-confirming {
    border-color: var(--vz-editor-error);
    background: var(--vz-editor-error);
    color: var(--vz-editor-on-error);
  }

  .versions-draft-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  .versions-draft-error {
    margin: 0.25rem 0 0;
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-xs);
  }

  .versions-secondary {
    min-height: 44px;
    padding: 0.375rem 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .versions-secondary:hover:not(:disabled) {
    background: var(--vz-editor-bg-selected);
    border-color: var(--vz-editor-primary);
  }

  .versions-rename {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--vz-editor-divider);
  }

  .versions-rename-input {
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
  }

  .versions-rename-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .versions-rename-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .versions-primary {
    min-height: 44px;
    padding: 0.375rem 0.75rem;
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .versions-primary:hover:not(:disabled) {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .versions-secondary:disabled,
  .versions-primary:disabled,
  .versions-rename-input:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .versions-rename-error {
    margin: 0;
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
  }

  .versions-diff {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--vz-editor-divider);
  }

  .versions-diff-against {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
  }

  .versions-diff-status,
  .versions-diff-empty {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-sm);
  }

  .versions-diff-error {
    margin: 0;
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
  }

  .versions-diff-summary,
  .versions-diff-extra {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin: 0;
  }

  .versions-diff-chip {
    display: inline-flex;
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
  }

  .versions-diff-chip--added {
    background: var(--vz-editor-success-surface);
    color: var(--vz-editor-success-text);
  }

  .versions-diff-chip--removed {
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
  }

  .versions-diff-chip--modified {
    background: var(--vz-editor-warning-surface);
    color: var(--vz-editor-warning-text);
  }

  .versions-diff-chip--moved {
    background: var(--vz-editor-info-surface);
    color: var(--vz-editor-info-text);
  }

  .versions-diff-list {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .versions-diff-item {
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--vz-editor-divider);
    border-left: 3px solid var(--vz-editor-border-strong);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-panel);
  }

  .versions-diff-item--added {
    border-left-color: var(--vz-editor-success-text);
  }

  .versions-diff-item--removed {
    border-left-color: var(--vz-editor-error);
  }

  .versions-diff-item--modified {
    border-left-color: var(--vz-editor-warning);
  }

  .versions-diff-item--moved {
    border-left-color: var(--vz-editor-info);
  }

  .versions-diff-item-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.375rem;
  }

  .versions-diff-kind {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--vz-editor-text-secondary);
  }

  .versions-diff-kind--added {
    color: var(--vz-editor-success-text);
  }

  .versions-diff-kind--removed {
    color: var(--vz-editor-error-text);
  }

  .versions-diff-kind--modified {
    color: var(--vz-editor-warning-text);
  }

  .versions-diff-kind--moved {
    color: var(--vz-editor-info-text);
  }

  .versions-diff-block {
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
  }

  .versions-diff-id {
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
  }

  .versions-diff-details {
    margin: 0.25rem 0 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    line-height: 1.4;
  }

  .versions-empty {
    margin: 0;
    padding: 1rem;
    border: 1px dashed var(--vz-editor-border-strong);
    border-radius: var(--vz-editor-radius-sm);
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-md);
    text-align: center;
  }

  .versions-note {
    margin: 1rem 0 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
  }

  @media (max-width: 640px) {
    .versions-draft,
    .versions-item-main {
      flex-direction: column;
      align-items: stretch;
    }

    .versions-actions {
      justify-content: flex-start;
    }

    .versions-rename-actions {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>

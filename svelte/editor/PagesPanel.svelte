<script lang="ts">
  import type { EditorStore } from '../stores/editorStore.svelte';
  import {
    MAX_PAGE_DESCRIPTION_LENGTH,
    MAX_PAGE_SLUG_LENGTH,
    MAX_PAGE_TITLE_LENGTH,
    normalizePageSlug,
    type PageRepository,
  } from '../../core/storage/pageRepository';
  import { MAX_PAGES_BACKUP_BYTES } from '../pages/pageBackup';
  import { getLocale, t } from '../i18n';

  interface Props {
    open: boolean;
    store: EditorStore;
    repository: PageRepository;
    onclose: () => void;
  }

  let { open, store, repository, onclose }: Props = $props();
  const uid = $props.id();
  let slug = $state('');
  let title = $state('');
  let description = $state('');
  let error = $state<string | null>(null);
  let creating = $state(false);
  let openingId = $state<string | null>(null);
  let deletingId = $state<string | null>(null);
  let pendingDeleteId = $state<string | null>(null);
  let editingId = $state<string | null>(null);
  let editSlug = $state('');
  let editTitle = $state('');
  let editDescription = $state('');
  let editError = $state<string | null>(null);
  let savingEdit = $state(false);
  let duplicatingFromId = $state<string | null>(null);
  let duplicateSlug = $state('');
  let duplicateTitle = $state('');
  let duplicateDescription = $state('');
  let duplicateError = $state<string | null>(null);
  let duplicating = $state(false);
  let backupAction = $state<'export' | 'import' | null>(null);
  let backupNotice = $state<string | null>(null);
  let searchQuery = $state('');
  const backupBusy = $derived(backupAction !== null);
  const backupDisabled = $derived(
    backupBusy ||
      creating ||
      openingId !== null ||
      deletingId !== null ||
      savingEdit ||
      duplicating ||
      editingId !== null ||
      duplicatingFromId !== null ||
      store.isLoadingPages,
  );
  const trimmedSearch = $derived(searchQuery.trim());
  const searchDisabled = $derived(
    backupBusy ||
      creating ||
      openingId !== null ||
      deletingId !== null ||
      savingEdit ||
      duplicating ||
      editingId !== null ||
      duplicatingFromId !== null,
  );
  const filteredPages = $derived.by(() => {
    const needle = normalizeSearchText(trimmedSearch);
    if (needle.length === 0) return store.pages;
    return store.pages.filter((page) =>
      normalizeSearchText(`${page.title} ${page.slug}`).includes(needle),
    );
  });

  $effect(() => {
    if (!open) return;
    void store.loadPages(repository);
    pendingDeleteId = null;
    editingId = null;
    editError = null;
    duplicatingFromId = null;
    duplicateError = null;
    error = null;
    backupAction = null;
    backupNotice = null;
    searchQuery = '';
  });

  function normalizeSearchText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(getLocale(), {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function closePanel(): void {
    if (backupBusy) return;
    pendingDeleteId = null;
    editingId = null;
    editError = null;
    duplicatingFromId = null;
    duplicateError = null;
    error = null;
    backupNotice = null;
    backupAction = null;
    onclose();
  }

  function pageLabel(page: { title: string; slug: string }): string {
    return page.title.trim() || page.slug;
  }

  function startEdit(page: { id: string; slug: string; title: string; description: string }): void {
    if (
      backupBusy ||
      creating ||
      openingId ||
      deletingId ||
      savingEdit ||
      duplicating ||
      duplicatingFromId
    ) {
      return;
    }
    editingId = page.id;
    editSlug = page.slug;
    editTitle = page.title;
    editDescription = page.description;
    editError = null;
    pendingDeleteId = null;
    error = null;
  }

  function cancelEdit(): void {
    editingId = null;
    editError = null;
  }

  function startDuplicate(page: {
    id: string;
    slug: string;
    title: string;
    description: string;
  }): void {
    if (backupBusy || creating || openingId || deletingId || savingEdit || duplicating || editingId)
      return;
    duplicatingFromId = page.id;
    duplicateSlug = `${page.slug}-${t('pages.duplicateSlugSuffix')}`.slice(0, MAX_PAGE_SLUG_LENGTH);
    duplicateTitle = `${pageLabel(page)} (${t('pages.copySuffix')})`.slice(
      0,
      MAX_PAGE_TITLE_LENGTH,
    );
    duplicateDescription = page.description.slice(0, MAX_PAGE_DESCRIPTION_LENGTH);
    duplicateError = null;
    pendingDeleteId = null;
    error = null;
  }

  function cancelDuplicate(): void {
    duplicatingFromId = null;
    duplicateError = null;
  }

  async function saveDuplicate(event: SubmitEvent, id: string): Promise<void> {
    event.preventDefault();
    if (duplicating) return;
    duplicateError = null;
    error = null;
    const normalized = normalizePageSlug(duplicateSlug);
    if (!normalized) {
      duplicateError = t('pages.errorSlug');
      return;
    }
    duplicating = true;
    try {
      const ok = await store.duplicateRepositoryPage(repository, id, {
        slug: normalized,
        title: duplicateTitle.trim(),
        description: duplicateDescription.trim(),
      });
      if (!ok) {
        duplicateError = t('pages.errorDuplicate');
        store.clearError();
        return;
      }
      duplicatingFromId = null;
      closePanel();
    } finally {
      duplicating = false;
    }
  }

  async function saveEdit(event: SubmitEvent, id: string): Promise<void> {
    event.preventDefault();
    if (savingEdit) return;
    editError = null;
    error = null;
    const normalized = normalizePageSlug(editSlug);
    if (!normalized) {
      editError = t('pages.errorSlug');
      return;
    }
    savingEdit = true;
    try {
      const ok = await store.updateRepositoryPageMetadata(repository, id, {
        slug: normalized,
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      if (!ok) {
        editError = t('pages.errorUpdate');
        store.clearError();
        return;
      }
      editingId = null;
    } finally {
      savingEdit = false;
    }
  }

  async function openPage(id: string): Promise<void> {
    if (
      backupBusy ||
      openingId ||
      deletingId ||
      creating ||
      savingEdit ||
      duplicating ||
      editingId ||
      duplicatingFromId
    ) {
      return;
    }
    error = null;
    openingId = id;
    const ok = await store.openRepositoryPage(repository, id);
    openingId = null;
    if (ok) {
      closePanel();
    } else {
      error = t('pages.errorOpen');
      store.clearError();
    }
  }

  async function deletePage(id: string): Promise<void> {
    if (
      backupBusy ||
      openingId ||
      deletingId ||
      creating ||
      savingEdit ||
      duplicating ||
      editingId ||
      duplicatingFromId
    ) {
      return;
    }
    if (pendingDeleteId !== id) {
      pendingDeleteId = id;
      return;
    }
    error = null;
    deletingId = id;
    const ok = await store.deleteRepositoryPage(repository, id);
    deletingId = null;
    pendingDeleteId = null;
    if (!ok) {
      error = t('pages.errorDelete');
      store.clearError();
    }
  }

  async function createPage(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (
      backupBusy ||
      creating ||
      openingId ||
      deletingId ||
      savingEdit ||
      duplicating ||
      editingId ||
      duplicatingFromId
    ) {
      return;
    }
    error = null;
    const normalized = normalizePageSlug(slug);
    if (!normalized) {
      error = t('pages.errorSlug');
      return;
    }
    creating = true;
    try {
      if (store.currentPageId && store.isDirty) {
        const saved = await store.saveRepositoryPage(repository);
        if (!saved) {
          error = t('pages.errorCreate');
          store.clearError();
          return;
        }
      }
      const ok = await store.createRepositoryPage(repository, {
        slug: normalized,
        title: title.trim(),
        description: description.trim(),
      });
      if (!ok) {
        error = t('pages.errorCreate');
        store.clearError();
        return;
      }
      slug = '';
      title = '';
      description = '';
      closePanel();
    } finally {
      creating = false;
    }
  }

  async function handleExportBackup(): Promise<void> {
    if (backupDisabled || store.pages.length === 0) return;
    error = null;
    backupNotice = null;
    backupAction = 'export';
    try {
      const json = await store.exportRepositoryBackup(repository);
      if (!json) {
        error = t('pages.errorExport');
        store.clearError();
        return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'venezia-pages-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      backupNotice = t('pages.exported');
    } finally {
      backupAction = null;
    }
  }

  async function handleImportBackupFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || backupDisabled) {
      input.value = '';
      return;
    }
    error = null;
    backupNotice = null;
    backupAction = 'import';
    try {
      if (file.size > MAX_PAGES_BACKUP_BYTES) {
        error = t('pages.errorImportTooLarge', {
          size: MAX_PAGES_BACKUP_BYTES / (1024 * 1024),
        });
        return;
      }
      const text = await file.text();
      const ok = await store.importRepositoryBackup(repository, text);
      if (!ok) {
        error = t('pages.errorImport');
        store.clearError();
        return;
      }
      backupNotice = t('pages.imported');
    } catch {
      error = t('pages.errorImport');
      store.clearError();
    } finally {
      backupAction = null;
      input.value = '';
    }
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') closePanel();
  }}
/>

{#if open}
  <div class="pages-layer">
    <button type="button" class="pages-backdrop" aria-label={t('pages.close')} onclick={closePanel}
    ></button>
    <div class="pages-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="pages-header">
        <h2 id={`${uid}-title`}>{t('pages.title')}</h2>
        <button
          type="button"
          class="pages-close"
          aria-label={t('pages.close')}
          title={t('pages.close')}
          onclick={closePanel}
        >
          ×
        </button>
      </header>

      {#if error}
        <p class="pages-error" role="alert">{error}</p>
      {/if}

      {#if backupNotice}
        <p class="pages-notice" role="status">{backupNotice}</p>
      {/if}

      <section class="pages-section" aria-label={t('pages.listLabel')}>
        {#if store.isLoadingPages}
          <p class="pages-empty">{t('pages.loading')}</p>
        {:else if store.pages.length === 0}
          <p class="pages-empty">{t('pages.empty')}</p>
        {:else}
          <div class="pages-search">
            <input
              type="search"
              class="pages-search-input"
              bind:value={searchQuery}
              placeholder={t('pages.searchPlaceholder')}
              aria-label={t('pages.searchLabel')}
              autocomplete="off"
              disabled={searchDisabled}
            />
            {#if searchQuery}
              <button
                type="button"
                class="pages-secondary pages-search-clear"
                aria-label={t('pages.clearSearch')}
                disabled={searchDisabled}
                onclick={() => (searchQuery = '')}
              >
                {t('pages.clearSearch')}
              </button>
            {/if}
          </div>
          {#if filteredPages.length === 0}
            <p class="pages-empty" role="status">{t('pages.noResults')}</p>
          {:else}
            <ul class="pages-list">
              {#each filteredPages as page, index (page.id)}
                {@const isCurrent = store.currentPageId === page.id}
                {@const label = pageLabel(page)}
                {@const locked =
                  backupBusy ||
                  creating ||
                  openingId !== null ||
                  deletingId !== null ||
                  savingEdit ||
                  duplicating ||
                  editingId !== null ||
                  duplicatingFromId !== null}
                <li class="pages-item" class:is-current={isCurrent}>
                  <div class="pages-item-main">
                    <p class="pages-item-title">{label}</p>
                    <p class="pages-item-slug">/{page.slug}</p>
                    <p class="pages-item-meta">
                      <span class={`pages-status pages-status--${page.status}`}>
                        {page.status === 'published'
                          ? t('pages.status.published')
                          : t('pages.status.draft')}
                      </span>
                      <span>{t('pages.blocks', { count: page.blockCount })}</span>
                      <span>{formatDate(page.updatedAt)}</span>
                    </p>
                  </div>
                  {#if editingId === page.id}
                    <form class="pages-edit" onsubmit={(event) => saveEdit(event, page.id)}>
                      <div class="pages-field">
                        <label for={`${uid}-edit-slug-${index}`}>{t('pages.slugLabel')}</label>
                        <input
                          id={`${uid}-edit-slug-${index}`}
                          type="text"
                          required
                          maxlength={MAX_PAGE_SLUG_LENGTH}
                          autocomplete="off"
                          spellcheck="false"
                          placeholder={t('pages.slugPlaceholder')}
                          bind:value={editSlug}
                          disabled={savingEdit}
                        />
                      </div>
                      <div class="pages-field">
                        <label for={`${uid}-edit-title-${index}`}>{t('pages.titleLabel')}</label>
                        <input
                          id={`${uid}-edit-title-${index}`}
                          type="text"
                          maxlength={MAX_PAGE_TITLE_LENGTH}
                          placeholder={t('pages.titlePlaceholder')}
                          bind:value={editTitle}
                          disabled={savingEdit}
                        />
                      </div>
                      <div class="pages-field">
                        <label for={`${uid}-edit-description-${index}`}>
                          {t('pages.descriptionLabel')}
                        </label>
                        <textarea
                          id={`${uid}-edit-description-${index}`}
                          rows="2"
                          maxlength={MAX_PAGE_DESCRIPTION_LENGTH}
                          placeholder={t('pages.descriptionPlaceholder')}
                          bind:value={editDescription}
                          disabled={savingEdit}></textarea>
                      </div>
                      {#if editError}
                        <p class="pages-error" role="alert">{editError}</p>
                      {/if}
                      <div class="pages-item-actions">
                        <button type="submit" class="pages-primary" disabled={savingEdit}>
                          {savingEdit ? t('pages.saving') : t('pages.save')}
                        </button>
                        <button
                          type="button"
                          class="pages-secondary"
                          disabled={savingEdit}
                          onclick={cancelEdit}
                        >
                          {t('pages.cancel')}
                        </button>
                      </div>
                    </form>
                  {:else if duplicatingFromId === page.id}
                    <form class="pages-edit" onsubmit={(event) => saveDuplicate(event, page.id)}>
                      <p class="pages-edit-heading">{t('pages.duplicateTitle')}</p>
                      <div class="pages-field">
                        <label for={`${uid}-dup-slug-${index}`}>{t('pages.slugLabel')}</label>
                        <input
                          id={`${uid}-dup-slug-${index}`}
                          type="text"
                          required
                          maxlength={MAX_PAGE_SLUG_LENGTH}
                          autocomplete="off"
                          spellcheck="false"
                          placeholder={t('pages.slugPlaceholder')}
                          bind:value={duplicateSlug}
                          disabled={duplicating}
                        />
                      </div>
                      <div class="pages-field">
                        <label for={`${uid}-dup-title-${index}`}>{t('pages.titleLabel')}</label>
                        <input
                          id={`${uid}-dup-title-${index}`}
                          type="text"
                          maxlength={MAX_PAGE_TITLE_LENGTH}
                          placeholder={t('pages.titlePlaceholder')}
                          bind:value={duplicateTitle}
                          disabled={duplicating}
                        />
                      </div>
                      <div class="pages-field">
                        <label for={`${uid}-dup-description-${index}`}>
                          {t('pages.descriptionLabel')}
                        </label>
                        <textarea
                          id={`${uid}-dup-description-${index}`}
                          rows="2"
                          maxlength={MAX_PAGE_DESCRIPTION_LENGTH}
                          placeholder={t('pages.descriptionPlaceholder')}
                          bind:value={duplicateDescription}
                          disabled={duplicating}></textarea>
                      </div>
                      {#if duplicateError}
                        <p class="pages-error" role="alert">{duplicateError}</p>
                      {/if}
                      <div class="pages-item-actions">
                        <button type="submit" class="pages-primary" disabled={duplicating}>
                          {duplicating ? t('pages.duplicating') : t('pages.duplicateSave')}
                        </button>
                        <button
                          type="button"
                          class="pages-secondary"
                          disabled={duplicating}
                          onclick={cancelDuplicate}
                        >
                          {t('pages.cancel')}
                        </button>
                      </div>
                    </form>
                  {:else}
                    <div class="pages-item-actions">
                      {#if isCurrent}
                        <span class="pages-current-badge">{t('pages.current')}</span>
                      {:else}
                        <button
                          type="button"
                          class="pages-secondary"
                          aria-label={t('pages.open', { title: label, slug: page.slug })}
                          disabled={locked}
                          onclick={() => openPage(page.id)}
                        >
                          {t('pages.openShort')}
                        </button>
                      {/if}
                      <button
                        type="button"
                        class="pages-secondary"
                        aria-label={t('pages.edit', { title: label, slug: page.slug })}
                        disabled={locked}
                        onclick={() => startEdit(page)}
                      >
                        {t('pages.editShort')}
                      </button>
                      <button
                        type="button"
                        class="pages-secondary"
                        aria-label={t('pages.duplicate', { title: label, slug: page.slug })}
                        disabled={locked}
                        onclick={() => startDuplicate(page)}
                      >
                        {t('pages.duplicateShort')}
                      </button>
                      <button
                        type="button"
                        class="pages-danger"
                        class:is-confirming={pendingDeleteId === page.id}
                        aria-label={pendingDeleteId === page.id
                          ? t('pages.deleteConfirm', { title: label, slug: page.slug })
                          : t('pages.delete', { title: label, slug: page.slug })}
                        disabled={locked}
                        onclick={() => deletePage(page.id)}
                      >
                        {pendingDeleteId === page.id
                          ? t('pages.deleteConfirmShort')
                          : t('pages.deleteShort')}
                      </button>
                    </div>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      </section>

      <section class="pages-section" aria-label={t('pages.backupTitle')}>
        <h3 class="pages-subtitle">{t('pages.backupTitle')}</h3>
        <p class="pages-backup-hint">{t('pages.backupHint')}</p>
        <div class="pages-backup-actions">
          <button
            type="button"
            class="pages-secondary"
            disabled={backupDisabled || store.pages.length === 0}
            onclick={handleExportBackup}
          >
            {backupAction === 'export' ? t('pages.exporting') : t('pages.exportBackup')}
          </button>
          <label class={['pages-secondary pages-file-label', { 'is-disabled': backupDisabled }]}>
            {backupAction === 'import' ? t('pages.importing') : t('pages.importBackup')}
            <input
              type="file"
              class="pages-file-input"
              accept=".json,application/json"
              disabled={backupDisabled}
              onchange={handleImportBackupFile}
            />
          </label>
        </div>
      </section>

      <section class="pages-section">
        <h3 class="pages-subtitle">{t('pages.createTitle')}</h3>
        <form class="pages-create" onsubmit={createPage}>
          <div class="pages-field">
            <label for={`${uid}-slug`}>{t('pages.slugLabel')}</label>
            <input
              id={`${uid}-slug`}
              type="text"
              required
              maxlength={MAX_PAGE_SLUG_LENGTH}
              autocomplete="off"
              spellcheck="false"
              placeholder={t('pages.slugPlaceholder')}
              bind:value={slug}
              disabled={creating || editingId !== null || duplicatingFromId !== null || backupBusy}
            />
          </div>
          <div class="pages-field">
            <label for={`${uid}-title-input`}>{t('pages.titleLabel')}</label>
            <input
              id={`${uid}-title-input`}
              type="text"
              maxlength={MAX_PAGE_TITLE_LENGTH}
              placeholder={t('pages.titlePlaceholder')}
              bind:value={title}
              disabled={creating || editingId !== null || duplicatingFromId !== null || backupBusy}
            />
          </div>
          <div class="pages-field">
            <label for={`${uid}-description`}>{t('pages.descriptionLabel')}</label>
            <textarea
              id={`${uid}-description`}
              rows="2"
              maxlength={MAX_PAGE_DESCRIPTION_LENGTH}
              placeholder={t('pages.descriptionPlaceholder')}
              bind:value={description}
              disabled={creating || editingId !== null || duplicatingFromId !== null || backupBusy}
            ></textarea>
          </div>
          <button
            type="submit"
            class="pages-primary"
            disabled={creating || editingId !== null || duplicatingFromId !== null || backupBusy}
          >
            {creating ? t('pages.creating') : t('pages.create')}
          </button>
        </form>
      </section>
    </div>
  </div>
{/if}

<style>
  .pages-layer {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .pages-backdrop {
    position: absolute;
    inset: 0;
    border: 0;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .pages-dialog {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: min(640px, 100%);
    max-height: min(85vh, 720px);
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

  .pages-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .pages-header h2 {
    margin: 0;
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .pages-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .pages-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .pages-error {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
  }

  .pages-notice {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-success);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-success-surface);
    color: var(--vz-editor-success-text);
  }

  .pages-backup-hint {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-md);
  }

  .pages-backup-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .pages-file-label {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    text-align: center;
  }

  .pages-file-label.is-disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .pages-file-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .pages-file-input:disabled {
    cursor: not-allowed;
  }

  .pages-file-label:focus-within {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 2px;
  }

  .pages-file-input:focus-visible {
    outline: none;
  }

  .pages-section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
  }

  .pages-empty {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
  }

  .pages-search {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }

  .pages-search-input {
    flex: 1 1 12rem;
    min-width: 0;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    font: inherit;
    color: var(--vz-editor-text-primary);
    background: var(--vz-editor-bg-field);
  }

  .pages-search-input::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .pages-search-clear {
    flex: 0 0 auto;
  }

  .pages-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .pages-item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .pages-item.is-current {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-info-surface);
  }

  .pages-item-main {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
  }

  .pages-item-title {
    margin: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .pages-item-slug {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-md);
  }

  .pages-item-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-sm);
  }

  .pages-status {
    font-weight: 600;
  }

  .pages-status--published {
    color: var(--vz-editor-success-text);
  }

  .pages-status--draft {
    color: var(--vz-editor-warning-text);
  }

  .pages-item-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .pages-current-badge {
    color: var(--vz-editor-primary);
    font-size: var(--vz-editor-font-size-md);
    font-weight: 600;
  }

  .pages-secondary,
  .pages-danger,
  .pages-primary {
    min-height: 44px;
    padding: 0.5rem 0.9rem;
    border-radius: var(--vz-editor-radius-sm);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .pages-secondary {
    border: 1px solid var(--vz-editor-divider);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
  }

  .pages-secondary:hover:not(:disabled) {
    background: var(--vz-editor-bg-selected);
  }

  .pages-danger {
    border: 1px solid var(--vz-editor-error);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
  }

  .pages-danger:hover:not(:disabled) {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .pages-danger.is-confirming {
    background: var(--vz-editor-error);
    color: var(--vz-editor-on-error);
  }

  .pages-primary {
    border: 1px solid var(--vz-editor-primary);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
  }

  .pages-primary:hover:not(:disabled) {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .pages-subtitle {
    margin: 0;
    font-size: var(--vz-editor-font-size-md);
  }

  .pages-edit {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 100%;
    padding-top: 0.5rem;
    border-top: 1px solid var(--vz-editor-divider);
  }

  .pages-edit-heading {
    margin: 0;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-md);
    font-weight: 600;
  }

  .pages-edit .pages-item-actions {
    justify-content: flex-start;
  }

  .pages-create {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .pages-field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .pages-field label {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .pages-field input,
  .pages-field textarea {
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    color: var(--vz-editor-text-primary);
    background: var(--vz-editor-bg-field);
  }

  .pages-field input::placeholder,
  .pages-field textarea::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .pages-field input:focus,
  .pages-field textarea:focus,
  .pages-search-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  button:focus-visible,
  input:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 2px;
  }
</style>

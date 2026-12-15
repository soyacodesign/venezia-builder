<script lang="ts">
  import type { EditorStore } from '../stores/editorStore.svelte';
  import type { VersionedStorageAdapter } from '../../core/storage/versionedAdapter';
  import { flattenBlocks } from '../../core/page/flattenBlocks';
  import { getLocale, t } from '../i18n';

  interface Props {
    open: boolean;
    store: EditorStore;
    adapter: VersionedStorageAdapter;
    onclose: () => void;
  }

  let { open, store, adapter, onclose }: Props = $props();
  const uid = $props.id();
  let draftExists = $state(false);
  const currentBlockCount = $derived(flattenBlocks(store.currentPage.blocks).length);

  $effect(() => {
    if (!open) return;
    void store.loadVersions(adapter);
    void refreshDraft();
  });

  async function refreshDraft(): Promise<void> {
    if (!adapter.loadDraft) {
      draftExists = false;
      return;
    }
    try {
      draftExists = (await adapter.loadDraft()) !== null;
    } catch {
      draftExists = false;
    }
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

  async function openDraft(): Promise<void> {
    if (await store.loadDraft(adapter)) onclose();
  }

  async function restore(id: string): Promise<void> {
    if (await store.restoreVersion(adapter, id)) onclose();
  }

  async function removeVersion(id: string): Promise<void> {
    await store.deleteVersion(adapter, id);
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') onclose();
  }}
/>

{#if open}
  <div class="versions-layer">
    <button
      type="button"
      class="versions-backdrop"
      aria-label={t('versions.close')}
      onclick={onclose}
    ></button>
    <div class="versions-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="versions-header">
        <h2 id={`${uid}-title`}>{t('versions.title')}</h2>
        <button
          type="button"
          class="versions-close"
          aria-label={t('versions.close')}
          onclick={onclose}
        >
          ×
        </button>
      </header>

      {#if adapter.loadDraft && draftExists}
        <section class="versions-draft">
          <div>
            <h3>{t('versions.draft')}</h3>
            <p>{t('versions.draftHint')}</p>
            {#if store.lastAutosavedAt}
              <p class="versions-meta">
                {t('versions.autosavedAt', { date: formatDate(store.lastAutosavedAt) })}
              </p>
            {/if}
          </div>
          <button type="button" class="versions-secondary" onclick={openDraft}>
            {t('versions.openDraft')}
          </button>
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
          {#each store.versions as version (version.id)}
            <li class="versions-item">
              <div>
                <p class="versions-date">{formatDate(version.createdAt)}</p>
                <p class="versions-status">{t('versions.statusPublished')}</p>
                {#if version.blockCount !== undefined}
                  <p class="versions-status">
                    {t('versions.blocks', { count: version.blockCount })}
                  </p>
                {/if}
              </div>
              <div class="versions-actions">
                <button
                  type="button"
                  class="versions-secondary"
                  onclick={() => restore(version.id)}
                >
                  {t('versions.restore')}
                </button>
                {#if adapter.deleteVersion}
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
    background: rgb(15 23 42 / 0.6);
    cursor: pointer;
  }

  .versions-dialog {
    position: relative;
    width: min(640px, 100%);
    max-height: min(760px, 90vh);
    overflow-y: auto;
    padding: 1.25rem;
    border-radius: 0.5rem;
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 20px 40px rgb(15 23 42 / 0.3);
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
    font-size: 1.25rem;
  }

  .versions-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    font-size: 1.25rem;
    cursor: pointer;
  }

  .versions-draft {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem;
    margin-bottom: 1rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    background: #f8fafc;
  }

  .versions-draft h3,
  .versions-subtitle {
    margin: 0 0 0.25rem;
    font-size: 0.875rem;
  }

  .versions-draft p {
    margin: 0;
    color: #475569;
    font-size: 0.75rem;
  }

  .versions-meta {
    margin-top: 0.25rem !important;
    color: #64748b !important;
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
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
  }

  .versions-date {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .versions-status {
    margin: 0.125rem 0 0;
    color: #475569;
    font-size: 0.75rem;
  }

  .versions-current {
    margin: 0 0 0.75rem;
    color: #64748b;
    font-size: 0.75rem;
  }

  .versions-actions {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    flex-shrink: 0;
  }

  .versions-danger {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid #fca5a5;
    border-radius: 0.375rem;
    background: #fee2e2;
    color: #b91c1c;
    font-size: 1.125rem;
    cursor: pointer;
  }

  .versions-danger:hover {
    background: #fecaca;
  }

  .versions-secondary {
    min-height: 44px;
    padding: 0.375rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    color: #1d4ed8;
    font-weight: 600;
    cursor: pointer;
  }

  .versions-empty {
    margin: 0;
    padding: 1rem;
    border: 1px dashed #cbd5e1;
    border-radius: 0.375rem;
    color: #475569;
    font-size: 0.875rem;
    text-align: center;
  }

  .versions-note {
    margin: 1rem 0 0;
    color: #64748b;
    font-size: 0.75rem;
  }

  @media (max-width: 640px) {
    .versions-draft,
    .versions-item {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>

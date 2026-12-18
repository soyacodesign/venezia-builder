<script lang="ts">
  import type { MediaAdapter, MediaAsset } from './types';
  import { t } from '../i18n';

  interface Props {
    adapter: MediaAdapter;
    open: boolean;
    onclose: () => void;
    onselect: (asset: MediaAsset) => void;
  }

  let { adapter, open, onclose, onselect }: Props = $props();
  const uid = $props.id();
  let assets = $state<MediaAsset[]>([]);
  let error = $state<string | null>(null);
  let url = $state('');
  let alt = $state('');
  let width = $state('1200');
  let height = $state('800');

  $effect(() => {
    if (open) void load();
  });

  async function load(): Promise<void> {
    error = null;
    try {
      assets = await adapter.list();
    } catch {
      error = t('media.error');
    }
  }

  async function addAsset(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!adapter.add) return;
    error = null;
    try {
      const asset = await adapter.add({
        src: url,
        alt,
        width: Number(width),
        height: Number(height),
      });
      assets = [asset, ...assets];
      url = '';
      alt = '';
    } catch {
      error = t('media.error');
    }
  }

  async function upload(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !adapter.upload) return;
    error = null;
    try {
      const asset = await adapter.upload(file);
      assets = [asset, ...assets];
    } catch {
      error = t('media.error');
    } finally {
      input.value = '';
    }
  }

  async function removeAsset(id: string): Promise<void> {
    if (!adapter.remove) return;
    await adapter.remove(id);
    assets = assets.filter((asset) => asset.id !== id);
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') onclose();
  }}
/>

{#if open}
  <div class="media-layer">
    <button type="button" class="media-backdrop" aria-label={t('media.close')} onclick={onclose}
    ></button>
    <div class="media-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="media-header">
        <h2 id={`${uid}-title`}>{t('media.title')}</h2>
        <button type="button" class="media-close" aria-label={t('media.close')} onclick={onclose}>
          ×
        </button>
      </header>

      <form class="media-form" onsubmit={addAsset}>
        <label class="media-field" for={`${uid}-url`}>
          {t('media.url')}
          <input
            id={`${uid}-url`}
            type="url"
            required
            value={url}
            oninput={(event) => (url = event.currentTarget.value)}
            placeholder={t('schema.urlPlaceholder')}
          />
        </label>
        <label class="media-field" for={`${uid}-alt`}>
          {t('media.alt')}
          <input
            id={`${uid}-alt`}
            type="text"
            required
            value={alt}
            oninput={(event) => (alt = event.currentTarget.value)}
          />
        </label>
        <div class="media-size">
          <label class="media-field" for={`${uid}-width`}>
            {t('media.width')}
            <input
              id={`${uid}-width`}
              type="number"
              min="1"
              required
              value={width}
              oninput={(event) => (width = event.currentTarget.value)}
            />
          </label>
          <label class="media-field" for={`${uid}-height`}>
            {t('media.height')}
            <input
              id={`${uid}-height`}
              type="number"
              min="1"
              required
              value={height}
              oninput={(event) => (height = event.currentTarget.value)}
            />
          </label>
        </div>
        <button type="submit" class="media-primary" disabled={!adapter.add}>
          {t('media.add')}
        </button>
      </form>

      {#if adapter.upload}
        <label class="media-upload">
          {t('media.upload')}
          <input type="file" accept="image/*" onchange={upload} />
        </label>
      {:else}
        <p class="media-note">{t('media.noUpload')}</p>
      {/if}

      {#if error}
        <p class="media-error" role="alert">{error}</p>
      {/if}

      {#if assets.length === 0}
        <p class="media-empty">{t('media.empty')}</p>
      {:else}
        <ul class="media-grid">
          {#each assets as asset (asset.id)}
            <li class="media-card">
              <img
                src={asset.src}
                alt={asset.alt}
                width={asset.width}
                height={asset.height}
                loading="lazy"
                decoding="async"
              />
              <div class="media-meta">
                <strong>{asset.alt}</strong>
                <span>{asset.width} × {asset.height}</span>
              </div>
              <div class="media-actions">
                <button type="button" class="media-primary" onclick={() => onselect(asset)}>
                  {t('media.select')}
                </button>
                {#if adapter.remove}
                  <button
                    type="button"
                    class="media-danger"
                    aria-label={t('media.remove')}
                    onclick={() => removeAsset(asset.id)}
                  >
                    ×
                  </button>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
{/if}

<style>
  .media-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .media-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .media-dialog {
    position: relative;
    width: min(880px, 100%);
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

  .media-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .media-header h2 {
    margin: 0;
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .media-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .media-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .media-form {
    display: grid;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .media-field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .media-field input {
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
  }

  .media-field input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .media-size {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  .media-primary {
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

  .media-primary:hover:not(:disabled) {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .media-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .media-danger {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    cursor: pointer;
  }

  .media-danger:hover {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .media-upload {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-bottom: 1rem;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .media-note,
  .media-empty {
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-md);
  }

  .media-error {
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-md);
  }

  .media-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .media-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .media-card img {
    width: 100%;
    height: 120px;
    object-fit: cover;
    border-radius: var(--vz-editor-radius-sm);
  }

  .media-meta {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    font-size: var(--vz-editor-font-size-xs);
    color: var(--vz-editor-text-secondary);
  }

  .media-actions {
    display: flex;
    gap: 0.375rem;
    margin-top: auto;
  }

  .media-actions .media-primary {
    flex: 1;
  }
</style>

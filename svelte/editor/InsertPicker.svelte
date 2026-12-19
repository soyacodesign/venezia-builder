<script lang="ts">
  import { Search, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import { filterCatalogBlocks } from './widgetCatalog';
  import WidgetIcon from './WidgetIcon.svelte';

  interface Props {
    open: boolean;
    parentId: string | null;
    index: number;
    onclose: () => void;
    oninsert: (type: string, parentId: string | null, index: number) => void;
  }

  let { open, parentId, index, onclose, oninsert }: Props = $props();
  const uid = $props.id();
  let query = $state('');

  const filteredBlocks = $derived(filterCatalogBlocks(query));

  $effect(() => {
    if (open) query = '';
  });

  function insert(type: string): void {
    oninsert(type, parentId, index);
    onclose();
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') onclose();
  }}
/>

{#if open}
  <div class="insert-layer">
    <button type="button" class="insert-backdrop" aria-label={t('media.close')} onclick={onclose}
    ></button>
    <div class="insert-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="insert-header">
        <div>
          <h2 id={`${uid}-title`}>{t('editor.insertWidget')}</h2>
          <p>{t('editor.insertWidgetHint')}</p>
        </div>
        <button type="button" class="insert-close" aria-label={t('media.close')} onclick={onclose}>
          ×
        </button>
      </header>

      <div class="insert-search">
        <span class="insert-search-icon" aria-hidden="true">
          <Search size={16} />
        </span>
        <input
          type="search"
          bind:value={query}
          placeholder={t('blockPalette.searchPlaceholder')}
          aria-label={t('blockPalette.search')}
        />
        {#if query}
          <button
            type="button"
            class="insert-clear"
            aria-label={t('blockPalette.clearSearch')}
            onclick={() => (query = '')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        {/if}
      </div>

      {#if filteredBlocks.length === 0}
        <p class="insert-empty">{t('blockPalette.noResults')}</p>
      {:else}
        <div class="insert-grid">
          {#each filteredBlocks as block (block.type)}
            {@const label = translateBlockLabel(block.label)}
            <button
              type="button"
              class="insert-widget"
              aria-label={t('blockPalette.addBlock', { name: label })}
              onclick={() => insert(block.type)}
            >
              <span class="insert-widget-icon" aria-hidden="true">
                <WidgetIcon type={block.type} icon={block.icon} size={22} />
              </span>
              <span class="insert-widget-name">{label}</span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .insert-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .insert-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .insert-dialog {
    position: relative;
    width: min(720px, 100%);
    max-height: min(760px, 90vh);
    overflow-y: auto;
    padding: 1.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .insert-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.75rem;
  }

  .insert-header h2 {
    margin: 0;
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .insert-header p {
    margin: 0.25rem 0 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-sm);
  }

  .insert-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .insert-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-accent-fg);
  }

  .insert-search {
    position: relative;
    display: flex;
    align-items: center;
    margin-bottom: 0.75rem;
  }

  .insert-search-icon {
    position: absolute;
    left: 0.625rem;
    color: var(--vz-editor-text-tertiary);
    pointer-events: none;
  }

  .insert-search input {
    width: 100%;
    min-height: 44px;
    padding: 0.375rem 2rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
  }

  .insert-search input::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .insert-search input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .insert-search input:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .insert-clear {
    position: absolute;
    right: 0.25rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .insert-clear:hover {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .insert-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 0.5rem;
  }

  .insert-widget {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.5rem;
    min-height: 48px;
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    line-height: 1.2;
    text-align: left;
    cursor: pointer;
  }

  .insert-widget:hover {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .insert-widget:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 2px;
  }

  .insert-widget-icon {
    display: grid;
    place-items: center;
    flex: 0 0 auto;
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: 6px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
  }

  .insert-widget:hover .insert-widget-icon {
    border-color: var(--vz-editor-primary-muted);
    background: var(--vz-editor-primary-surface);
    color: var(--vz-editor-text-primary);
  }

  .insert-widget-name {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .insert-empty {
    margin: 0;
    padding: 1rem;
    border: 1px dashed var(--vz-editor-border-strong);
    border-radius: var(--vz-editor-radius-sm);
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-md);
    text-align: center;
  }
</style>

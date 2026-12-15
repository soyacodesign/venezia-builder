<script lang="ts">
  import { Search, X } from '@lucide/svelte';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import { FallbackWidgetIcon, filterCatalogBlocks, widgetIcons } from './widgetCatalog';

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
            {@const Icon = widgetIcons[block.icon] ?? FallbackWidgetIcon}
            <button
              type="button"
              class="insert-widget"
              aria-label={t('blockPalette.addBlock', { name: label })}
              onclick={() => insert(block.type)}
            >
              <span class="insert-widget-icon" aria-hidden="true"><Icon size={22} /></span>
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
    background: rgb(15 23 42 / 0.6);
    cursor: pointer;
  }

  .insert-dialog {
    position: relative;
    width: min(720px, 100%);
    max-height: min(760px, 90vh);
    overflow-y: auto;
    padding: 1.25rem;
    border-radius: 0.5rem;
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 20px 40px rgb(15 23 42 / 0.3);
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
    font-size: 1.25rem;
  }

  .insert-header p {
    margin: 0.25rem 0 0;
    color: #475569;
    font-size: 0.8125rem;
  }

  .insert-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    font-size: 1.25rem;
    cursor: pointer;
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
    color: #94a3b8;
    pointer-events: none;
  }

  .insert-search input {
    width: 100%;
    min-height: 44px;
    padding: 0.375rem 2rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #f8fafc;
    font: inherit;
    font-size: 0.875rem;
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
    border-radius: 0.25rem;
    background: transparent;
    color: #64748b;
    cursor: pointer;
  }

  .insert-clear:hover {
    background: #e2e8f0;
  }

  .insert-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 0.5rem;
  }

  .insert-widget {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-height: 72px;
    padding: 0.5rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    background: #ffffff;
    color: #1e293b;
    font-size: 0.8125rem;
    font-weight: 500;
    text-align: center;
    cursor: pointer;
  }

  .insert-widget:hover {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .insert-widget:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .insert-widget-icon {
    display: inline-flex;
    color: #475569;
  }

  .insert-widget:hover .insert-widget-icon {
    color: #1d4ed8;
  }

  .insert-widget-name {
    overflow-wrap: anywhere;
  }

  .insert-empty {
    margin: 0;
    padding: 1rem;
    border: 1px dashed #cbd5e1;
    border-radius: 0.375rem;
    color: #475569;
    font-size: 0.875rem;
    text-align: center;
  }
</style>

<script lang="ts">
  import { Search, X, ChevronDown } from '@lucide/svelte';
  import type { BlockSchema } from '../../core/types/schema';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import {
    DEFAULT_OPEN_GROUPS,
    PALETTE_GROUPS,
    blockByType,
    catalogSearchText,
    normalizeCatalogText,
  } from './widgetCatalog';
  import WidgetIcon from './WidgetIcon.svelte';
  import { beginBlockDrag, endBlockDrag } from './blockDrag';

  interface Props {
    onadd: (type: string) => void;
    searchInput?: HTMLInputElement | null;
  }

  let { onadd, searchInput = $bindable(null) }: Props = $props();

  let query = $state('');
  let openGroups = $state<Record<string, boolean>>({ ...DEFAULT_OPEN_GROUPS });

  const filteredGroups = $derived.by(() => {
    const needle = normalizeCatalogText(query.trim());

    return PALETTE_GROUPS.map((group) => {
      const blocks = group.types
        .map((type) => blockByType.get(type))
        .filter((block): block is BlockSchema => block !== undefined)
        .filter((block) => needle.length === 0 || catalogSearchText(block).includes(needle));
      return { ...group, blocks };
    }).filter((group) => group.blocks.length > 0);
  });

  const visibleCount = $derived(
    filteredGroups.reduce((total, group) => total + group.blocks.length, 0),
  );
  const isSearching = $derived(query.trim().length > 0);

  function isGroupOpen(groupId: string): boolean {
    return isSearching || openGroups[groupId] !== false;
  }

  function toggleGroup(groupId: string): void {
    if (isSearching) return;
    openGroups = { ...openGroups, [groupId]: !isGroupOpen(groupId) };
  }

  function handleDragStart(event: DragEvent, type: string): void {
    if (!event.dataTransfer) return;
    beginBlockDrag(type);
    event.dataTransfer.setData('application/x-venezia-block', type);
    event.dataTransfer.setData('text/plain', type);
    event.dataTransfer.effectAllowed = 'copy';
  }
</script>

<aside class="block-palette" aria-label={t('blockPalette.title')}>
  <div class="block-palette__header">
    <h3 class="block-palette__title">{t('blockPalette.title')}</h3>
    <span class="block-palette__count">{visibleCount}</span>
  </div>

  <div class="block-palette__tabs">
    <span class="block-palette__tab is-active">{t('blockPalette.tabWidgets')}</span>
  </div>

  <div class="block-palette__search">
    <span class="block-palette__search-icon" aria-hidden="true">
      <Search size={16} />
    </span>
    <input
      type="search"
      class="block-palette__search-input"
      bind:this={searchInput}
      bind:value={query}
      placeholder={t('blockPalette.searchPlaceholder')}
      aria-label={t('blockPalette.search')}
    />
    {#if query}
      <button
        type="button"
        class="block-palette__clear"
        aria-label={t('blockPalette.clearSearch')}
        onclick={() => (query = '')}
      >
        <X size={14} aria-hidden="true" />
      </button>
    {/if}
  </div>

  {#if filteredGroups.length === 0}
    <p class="block-palette__empty">{t('blockPalette.noResults')}</p>
  {:else}
    <div class="block-palette__groups">
      {#each filteredGroups as group (group.id)}
        <section class="block-palette__group">
          <button
            type="button"
            class="block-palette__group-toggle"
            aria-expanded={isGroupOpen(group.id)}
            aria-controls={`palette-group-${group.id}`}
            disabled={isSearching}
            onclick={() => toggleGroup(group.id)}
          >
            <span
              class={`block-palette__chevron ${!isGroupOpen(group.id) ? 'is-collapsed' : ''}`}
              aria-hidden="true"
            >
              <ChevronDown size={16} />
            </span>
            <span>{t(group.labelKey)}</span>
            <span class="block-palette__group-count">{group.blocks.length}</span>
          </button>

          {#if isGroupOpen(group.id)}
            <div id={`palette-group-${group.id}`} class="block-palette__grid">
              {#each group.blocks as block (block.type)}
                {@const label = translateBlockLabel(block.label)}
                <button
                  type="button"
                  class="block-palette__widget"
                  draggable="true"
                  aria-label={t('blockPalette.addBlock', { name: label })}
                  title={label}
                  onclick={() => onadd(block.type)}
                  ondragstart={(event) => handleDragStart(event, block.type)}
                  ondragend={endBlockDrag}
                >
                  <span class="block-palette__widget-icon" aria-hidden="true">
                    <WidgetIcon type={block.type} icon={block.icon} size={18} />
                  </span>
                  <span class="block-palette__widget-name">{label}</span>
                </button>
              {/each}
            </div>
          {/if}
        </section>
      {/each}
    </div>
  {/if}
</aside>

<style>
  .block-palette {
    width: 100%;
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    border-right: none;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    padding: 0.75rem;
    gap: 0.75rem;
    overflow: hidden;
    box-sizing: border-box;
  }

  .block-palette__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.25rem 0.25rem 0;
  }

  .block-palette__title {
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--vz-editor-text-primary);
    margin: 0;
  }

  .block-palette__count {
    min-width: 1.5rem;
    padding: 0.125rem 0.375rem;
    border-radius: 9999px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    text-align: center;
  }

  .block-palette__tabs {
    display: flex;
    border-bottom: 1px solid var(--vz-editor-divider);
    flex-shrink: 0;
  }

  .block-palette__tab {
    flex: 1;
    padding: 0.5rem 0.25rem;
    border-bottom: 2px solid transparent;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    text-align: center;
  }

  .block-palette__tab.is-active {
    border-bottom-color: var(--vz-editor-primary);
    color: var(--vz-editor-text-primary);
    font-weight: 600;
  }

  .block-palette__search {
    position: relative;
    display: flex;
    align-items: center;
  }

  .block-palette__search-icon {
    position: absolute;
    left: 0.625rem;
    color: var(--vz-editor-text-tertiary);
    pointer-events: none;
  }

  .block-palette__search-input {
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0.375rem 2rem 0.375rem 2rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
  }

  .block-palette__search-input::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .block-palette__search-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .block-palette__search-input:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .block-palette__search-input::-webkit-search-cancel-button,
  .block-palette__search-input::-webkit-search-decoration {
    -webkit-appearance: none;
    appearance: none;
  }

  .block-palette__clear {
    position: absolute;
    right: 0.25rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .block-palette__clear:hover {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .block-palette__groups {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-right: 0.125rem;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .block-palette__group {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .block-palette__group-toggle {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0.375rem 0.25rem;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .block-palette__group-toggle:hover:not(:disabled) {
    background: var(--vz-editor-bg-hover);
  }

  .block-palette__group-toggle:disabled {
    color: var(--vz-editor-text-secondary);
    cursor: default;
  }

  .block-palette__group-count {
    margin-left: auto;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
  }

  .block-palette__chevron {
    transition: transform 0.15s ease;
  }

  .block-palette__chevron.is-collapsed {
    transform: rotate(-90deg);
  }

  .block-palette__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem;
  }

  .block-palette__widget {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 0.5rem;
    min-height: 48px;
    padding: 0.3125rem 0.375rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    line-height: 1.18;
    text-align: left;
    cursor: grab;
  }

  .block-palette__widget:active {
    cursor: grabbing;
  }

  .block-palette__widget:hover {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .block-palette__widget-icon {
    display: grid;
    place-items: center;
    flex: 0 0 auto;
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: 6px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
  }

  .block-palette__widget:hover .block-palette__widget-icon {
    border-color: var(--vz-editor-primary-muted);
    background: var(--vz-editor-primary-surface);
    color: var(--vz-editor-text-primary);
  }

  .block-palette__widget-name {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .block-palette__empty {
    margin: 0;
    padding: 1rem 0.5rem;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-sm);
    text-align: center;
  }

  @media (max-width: 1024px) {
    .block-palette {
      width: 100%;
      max-height: none;
      border-right: none;
      border-bottom: 1px solid var(--vz-editor-divider);
      overflow: visible;
    }

    .block-palette__groups {
      max-height: 45vh;
    }

    .block-palette__grid {
      grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
    }
  }
</style>

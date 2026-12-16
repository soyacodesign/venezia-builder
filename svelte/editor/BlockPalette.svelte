<script lang="ts">
  import { Search, X, ChevronDown } from '@lucide/svelte';
  import type { BlockSchema } from '../../core/types/schema';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import {
    DEFAULT_OPEN_GROUPS,
    PALETTE_GROUPS,
    FallbackWidgetIcon,
    blockByType,
    catalogSearchText,
    normalizeCatalogText,
    widgetIcons,
  } from './widgetCatalog';

  interface Props {
    onadd: (type: string) => void;
    onaddcolumns?: ((count: 2 | 3 | 4) => void) | undefined;
  }

  const { onadd, onaddcolumns }: Props = $props();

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

  {#if onaddcolumns}
    <div class="block-palette__quick" role="group" aria-label={t('blockPalette.quickColumns')}>
      <span class="block-palette__quick-title">{t('blockPalette.quickColumns')}</span>
      <div class="block-palette__quick-buttons">
        {#each [2, 3, 4] as const as count (count)}
          {@const label = t('blockPalette.addColumns', { count })}
          <button
            type="button"
            class="block-palette__quick-btn"
            aria-label={label}
            title={label}
            onclick={() => onaddcolumns(count)}
          >
            <span
              class="block-palette__quick-bars"
              aria-hidden="true"
              style={`grid-template-columns: repeat(${count}, 1fr)`}
            >
              {#each Array.from({ length: count }) as _, index (index)}
                <span class="block-palette__quick-bar"></span>
              {/each}
            </span>
            <span class="block-palette__quick-count">{count}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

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
                {@const Icon = widgetIcons[block.icon] ?? FallbackWidgetIcon}
                <button
                  type="button"
                  class="block-palette__widget"
                  draggable="true"
                  aria-label={t('blockPalette.addBlock', { name: label })}
                  title={label}
                  onclick={() => onadd(block.type)}
                  ondragstart={(event) => handleDragStart(event, block.type)}
                >
                  <span class="block-palette__widget-icon" aria-hidden="true">
                    <Icon size={18} />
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
    width: 280px;
    background: #ffffff;
    border-right: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    padding: 0.75rem;
    gap: 0.625rem;
    overflow: hidden;
    box-sizing: border-box;
  }

  .block-palette__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .block-palette__title {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    margin: 0;
  }

  .block-palette__count {
    min-width: 1.5rem;
    padding: 0.125rem 0.375rem;
    border-radius: 9999px;
    background: #f1f5f9;
    color: #475569;
    font-size: 0.6875rem;
    font-weight: 600;
    text-align: center;
  }

  .block-palette__tabs {
    display: flex;
    border-bottom: 1px solid #e2e8f0;
    flex-shrink: 0;
  }

  .block-palette__tab {
    flex: 1;
    padding: 0.5rem 0.25rem;
    border-bottom: 2px solid transparent;
    color: #64748b;
    font-size: 0.75rem;
    font-weight: 600;
    text-align: center;
  }

  .block-palette__tab.is-active {
    border-bottom-color: #2563eb;
    color: #1d4ed8;
  }

  .block-palette__search {
    position: relative;
    display: flex;
    align-items: center;
  }

  .block-palette__search-icon {
    position: absolute;
    left: 0.625rem;
    color: #94a3b8;
    pointer-events: none;
  }

  .block-palette__search-input {
    width: 100%;
    min-height: 40px;
    padding: 0.375rem 2rem 0.375rem 2rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #f8fafc;
    color: #0f172a;
    font: inherit;
    font-size: 0.8125rem;
  }

  .block-palette__search-input::placeholder {
    color: #94a3b8;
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
    border-radius: 0.25rem;
    background: transparent;
    color: #64748b;
    cursor: pointer;
  }

  .block-palette__clear:hover {
    background: #e2e8f0;
  }

  .block-palette__quick {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex-shrink: 0;
  }

  .block-palette__quick-title {
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #475569;
  }

  .block-palette__quick-buttons {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.375rem;
  }

  .block-palette__quick-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    min-height: 36px;
    padding: 0.25rem 0.25rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    color: #1e293b;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .block-palette__quick-btn:hover {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .block-palette__quick-btn:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .block-palette__quick-bars {
    display: grid;
    gap: 2px;
    width: 100%;
  }

  .block-palette__quick-bar {
    height: 12px;
    border-radius: 2px;
    background: #93c5fd;
  }

  .block-palette__quick-btn:hover .block-palette__quick-bar {
    background: #2563eb;
  }

  .block-palette__quick-count {
    line-height: 1;
  }

  .block-palette__groups {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-right: 0.125rem;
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
    min-height: 40px;
    padding: 0.375rem 0.5rem;
    border: none;
    border-radius: 0.25rem;
    background: #f1f5f9;
    color: #334155;
    font-size: 0.75rem;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
  }

  .block-palette__group-toggle:hover {
    background: #e2e8f0;
  }

  .block-palette__group-toggle:disabled {
    cursor: default;
  }

  .block-palette__group-toggle:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  .block-palette__group-count {
    margin-left: auto;
    color: #475569;
    font-size: 0.6875rem;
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
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    min-height: 64px;
    padding: 0.5rem 0.25rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    background: #ffffff;
    color: #1e293b;
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.15;
    text-align: center;
    cursor: grab;
  }

  .block-palette__widget:active {
    cursor: grabbing;
  }

  .block-palette__widget:hover {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .block-palette__widget:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .block-palette__widget-icon {
    display: inline-flex;
    color: #475569;
  }

  .block-palette__widget:hover .block-palette__widget-icon {
    color: #1d4ed8;
  }

  .block-palette__widget-name {
    overflow-wrap: anywhere;
  }

  .block-palette__empty {
    margin: 0;
    padding: 1rem 0.5rem;
    color: #64748b;
    font-size: 0.8125rem;
    text-align: center;
  }

  @media (max-width: 1024px) {
    .block-palette {
      width: 100%;
      max-height: none;
      border-right: none;
      border-bottom: 1px solid #e2e8f0;
      overflow: visible;
    }

    .block-palette__groups {
      max-height: 45vh;
    }

    .block-palette__grid {
      grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
    }
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .block-palette__quick-btn {
      min-height: 44px;
    }
  }
</style>

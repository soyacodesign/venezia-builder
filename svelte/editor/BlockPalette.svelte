<script lang="ts">
  import * as icons from '@lucide/svelte';
  import { Search, X, ChevronDown } from '@lucide/svelte';
  import type { Component } from 'svelte';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { BLOCK_TYPES, type BlockSchema } from '../../core/types/schema';
  import { t } from '../i18n';
  import type { MessageKey } from '../i18n/messages';
  import { translateBlockLabel, translateCategory } from '../i18n/schemaLabels';

  interface Props {
    onadd: (type: string) => void;
  }

  interface PaletteGroup {
    id: string;
    labelKey: MessageKey;
    types: string[];
  }

  const { onadd }: Props = $props();

  const GROUP_DEFINITIONS: PaletteGroup[] = [
    {
      id: 'layout',
      labelKey: 'blockPalette.group.layout',
      types: ['container', 'columns', 'navbar'],
    },
    {
      id: 'basic',
      labelKey: 'blockPalette.group.basic',
      types: ['heading', 'text', 'button', 'image', 'divider', 'spacer', 'icon_box', 'cta'],
    },
    {
      id: 'content',
      labelKey: 'blockPalette.group.content',
      types: [
        'hero',
        'features',
        'faq',
        'testimonials',
        'plans',
        'schedules',
        'contact_info',
        'stats',
        'team',
      ],
    },
    { id: 'media', labelKey: 'blockPalette.group.media', types: ['gallery', 'carousel'] },
    { id: 'form', labelKey: 'blockPalette.group.form', types: ['lead_form'] },
  ];

  const DEFAULT_OPEN_GROUPS: Record<string, boolean> = {
    layout: true,
    basic: true,
    content: false,
    media: false,
    form: false,
  };

  const widgetIcons: Record<string, Component> = {
    'layout-template': icons.LayoutTemplate as unknown as Component,
    star: icons.Star as unknown as Component,
    'help-circle': icons.CircleQuestionMark as unknown as Component,
    'message-square': icons.MessageSquare as unknown as Component,
    'credit-card': icons.CreditCard as unknown as Component,
    calendar: icons.Calendar as unknown as Component,
    image: icons.Image as unknown as Component,
    'map-pin': icons.MapPin as unknown as Component,
    send: icons.Send as unknown as Component,
    heading: icons.Heading as unknown as Component,
    type: icons.Type as unknown as Component,
    'mouse-pointer': icons.MousePointer as unknown as Component,
    minus: icons.Minus as unknown as Component,
    'move-vertical': icons.MoveVertical as unknown as Component,
    menu: icons.Menu as unknown as Component,
    columns: icons.Columns2 as unknown as Component,
    box: icons.Box as unknown as Component,
    images: icons.Images as unknown as Component,
    megaphone: icons.Megaphone as unknown as Component,
    'bar-chart': icons.ChartBar as unknown as Component,
    users: icons.Users as unknown as Component,
  };
  const FallbackIcon = icons.Box as unknown as Component;

  const allBlocks = BLOCK_TYPES.map((type) => getBlockSchema(type)).filter(
    (block): block is BlockSchema => block !== undefined,
  );
  const blockByType = new Map(allBlocks.map((block) => [block.type, block]));

  let query = $state('');
  let openGroups = $state<Record<string, boolean>>({ ...DEFAULT_OPEN_GROUPS });

  function normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function searchText(block: BlockSchema): string {
    return normalize(
      [
        block.type,
        block.label,
        translateBlockLabel(block.label),
        block.category,
        translateCategory(block.category),
      ].join(' '),
    );
  }

  const filteredGroups = $derived.by(() => {
    const needle = normalize(query.trim());

    return GROUP_DEFINITIONS.map((group) => {
      const blocks = group.types
        .map((type) => blockByType.get(type))
        .filter((block): block is BlockSchema => block !== undefined)
        .filter((block) => needle.length === 0 || searchText(block).includes(needle));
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
</script>

<aside class="block-palette" aria-label={t('blockPalette.title')}>
  <div class="block-palette__header">
    <h3 class="block-palette__title">{t('blockPalette.title')}</h3>
    <span class="block-palette__count">{visibleCount}</span>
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
            <span>{t(group.labelKey)}</span>
            <span class="block-palette__group-count">{group.blocks.length}</span>
            <span
              class={`block-palette__chevron ${!isGroupOpen(group.id) ? 'is-collapsed' : ''}`}
              aria-hidden="true"
            >
              <ChevronDown size={16} />
            </span>
          </button>

          {#if isGroupOpen(group.id)}
            <div id={`palette-group-${group.id}`} class="block-palette__grid">
              {#each group.blocks as block (block.type)}
                {@const label = translateBlockLabel(block.label)}
                {@const Icon = widgetIcons[block.icon] ?? FallbackIcon}
                <button
                  type="button"
                  class="block-palette__widget"
                  aria-label={t('blockPalette.addBlock', { name: label })}
                  title={label}
                  onclick={() => onadd(block.type)}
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
    color: #64748b;
    font-size: 0.6875rem;
    font-weight: 600;
  }

  .block-palette__chevron {
    margin-left: auto;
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
    cursor: pointer;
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
</style>

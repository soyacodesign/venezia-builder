<script lang="ts">
  import type { Block } from '../../core/types/block';
  import type { EditorStore } from '../stores/editorStore.svelte';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { ChevronDown, ChevronRight } from '@lucide/svelte';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import { FallbackWidgetIcon, widgetIcons } from './widgetCatalog';
  import NavigatorNode from './NavigatorNode.svelte';

  interface Props {
    block: Block;
    depth: number;
    store: EditorStore;
    collapsed: Record<string, boolean>;
    ontoggle: (id: string) => void;
  }

  let { block, depth, store, collapsed, ontoggle }: Props = $props();
  const children = $derived(block.children ?? []);
  const hasChildren = $derived(children.length > 0);
  const isCollapsed = $derived(collapsed[block.id] === true);
  const schema = $derived(getBlockSchema(block.type));
  const label = $derived(translateBlockLabel(schema?.label ?? block.type));
  const Icon = $derived(widgetIcons[schema?.icon ?? ''] ?? FallbackWidgetIcon);
  const isSelected = $derived(block.id === store.selectedBlockId);
</script>

<li class="navigator-node">
  <div class="navigator-row" style={`padding-left: ${depth * 1.25}rem`}>
    {#if hasChildren}
      <button
        type="button"
        class="navigator-toggle"
        aria-expanded={!isCollapsed}
        aria-label={isCollapsed
          ? t('navigator.expand', { type: label })
          : t('navigator.collapse', { type: label })}
        title={isCollapsed
          ? t('navigator.expand', { type: label })
          : t('navigator.collapse', { type: label })}
        onclick={() => ontoggle(block.id)}
      >
        {#if isCollapsed}
          <ChevronRight size={16} aria-hidden="true" />
        {:else}
          <ChevronDown size={16} aria-hidden="true" />
        {/if}
      </button>
    {:else}
      <span class="navigator-spacer" aria-hidden="true"></span>
    {/if}

    <button
      type="button"
      class="navigator-select"
      class:is-selected={isSelected}
      aria-pressed={isSelected}
      onclick={() => store.selectBlock(block.id)}
    >
      <span class="navigator-icon" aria-hidden="true"><Icon size={16} /></span>
      <span class="navigator-label">{label}</span>
    </button>
  </div>

  {#if hasChildren && !isCollapsed}
    <ul class="navigator-children">
      {#each children as child (child.id)}
        <NavigatorNode block={child} depth={depth + 1} {store} {collapsed} {ontoggle} />
      {/each}
    </ul>
  {/if}
</li>

<style>
  .navigator-node {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .navigator-children {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .navigator-row {
    display: flex;
    align-items: center;
    gap: 0.125rem;
    min-height: 44px;
    border-radius: var(--vz-editor-radius-sm);
  }

  .navigator-row:hover {
    background: var(--vz-editor-bg-hover);
  }

  .navigator-toggle,
  .navigator-spacer {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    min-width: 36px;
    min-height: 44px;
    flex-shrink: 0;
  }

  .navigator-toggle {
    padding: 0;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .navigator-toggle:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .navigator-toggle:focus-visible,
  .navigator-select:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: -2px;
  }

  .navigator-select {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 0.25rem 0.5rem;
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

  .navigator-select:hover {
    color: var(--vz-editor-text-primary);
  }

  .navigator-select.is-selected {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-accent-fg);
    font-weight: 600;
  }

  .navigator-icon {
    display: inline-flex;
    flex-shrink: 0;
    color: var(--vz-editor-text-tertiary);
  }

  .navigator-select.is-selected .navigator-icon {
    color: var(--vz-editor-accent-fg);
  }

  .navigator-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>

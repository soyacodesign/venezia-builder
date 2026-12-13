<script lang="ts">
  import type { EditorStore } from '../stores/editorStore.svelte';
  import type { SpacingValue, CssColor, TokenOrValue } from '../../core/types/styles';
  import { getBlockSchema } from '../../core/blocks/registry';
  import HeroEditor from '../blocks/hero/editor/HeroEditor.svelte';
  import FeaturesEditor from '../blocks/features/editor/FeaturesEditor.svelte';
  import ColorControl from '../controls/ColorControl.svelte';
  import SpacingControl from '../controls/SpacingControl.svelte';
  import SchemaField from './SchemaField.svelte';
  import SchemaRepeater from './SchemaRepeater.svelte';

  interface Props {
    store: EditorStore;
  }

  const { store }: Props = $props();

  type Tab = 'content' | 'style' | 'advanced';
  let currentTab: Tab = $state('content');

  const selectedBlock = $derived(store.selectedBlock);
  const blockSchema = $derived(selectedBlock ? getBlockSchema(selectedBlock.type) : undefined);

  function updateContent(newContent: Record<string, unknown>) {
    if (!selectedBlock) return;
    store.updateBlockContent(selectedBlock.id, newContent);
  }

  function updateStyles(newStyles: Record<string, unknown>) {
    if (!selectedBlock) return;
    store.updateBlockStyles(selectedBlock.id, newStyles);
  }

  function updateAdvanced(newAdvanced: Record<string, unknown>) {
    if (!selectedBlock) return;
    store.updateBlockAdvanced(selectedBlock.id, newAdvanced);
  }
</script>

<aside class="properties-panel" aria-label="Properties Panel">
  {#if !selectedBlock}
    <div class="properties-panel__empty">
      <p>Select a block to edit its properties</p>
    </div>
  {:else}
    <div class="properties-panel__tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="properties-panel__tab"
        class:is-active={currentTab === 'content'}
        aria-selected={currentTab === 'content'}
        onclick={() => (currentTab = 'content')}
      >
        Content
      </button>
      <button
        type="button"
        role="tab"
        class="properties-panel__tab"
        class:is-active={currentTab === 'style'}
        aria-selected={currentTab === 'style'}
        onclick={() => (currentTab = 'style')}
      >
        Style
      </button>
      <button
        type="button"
        role="tab"
        class="properties-panel__tab"
        class:is-active={currentTab === 'advanced'}
        aria-selected={currentTab === 'advanced'}
        onclick={() => (currentTab = 'advanced')}
      >
        Advanced
      </button>
    </div>

    <div class="properties-panel__body">
      {#if currentTab === 'content'}
        <div class="properties-panel__section">
          {#if selectedBlock.type === 'hero'}
            <HeroEditor content={selectedBlock.content} onchange={updateContent} />
          {:else if selectedBlock.type === 'features'}
            <FeaturesEditor content={selectedBlock.content} onchange={updateContent} />
          {:else if blockSchema}
            {#each blockSchema.properties as property (property.name)}
              {@const rawValue = selectedBlock.content[property.name]}
              {#if property.type === 'repeater'}
                <SchemaRepeater
                  {property}
                  items={Array.isArray(rawValue)
                    ? (rawValue as Array<Record<string, unknown>>)
                    : []}
                  onchange={(items) => updateContent({ [property.name]: items })}
                />
              {:else}
                <SchemaField
                  {property}
                  value={rawValue}
                  onchange={(value) => updateContent({ [property.name]: value })}
                />
              {/if}
            {/each}
          {:else}
            <p>No editor available for this block type.</p>
          {/if}
        </div>
      {:else if currentTab === 'style'}
        <div class="properties-panel__section">
          <ColorControl
            label="Background Color"
            {...selectedBlock.styles?.backgroundColor
              ? { value: selectedBlock.styles.backgroundColor }
              : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) =>
              updateStyles({ ...selectedBlock.styles, backgroundColor: val })}
          />
          <ColorControl
            label="Text Color"
            {...selectedBlock.styles?.color ? { value: selectedBlock.styles.color } : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) =>
              updateStyles({ ...selectedBlock.styles, color: val })}
          />
          <SpacingControl
            label="Padding"
            {...selectedBlock.styles?.padding ? { value: selectedBlock.styles.padding } : {}}
            onchange={(val: SpacingValue) =>
              updateStyles({ ...selectedBlock.styles, padding: val })}
          />
        </div>
      {:else if currentTab === 'advanced'}
        <div class="properties-panel__section">
          <div class="form-group">
            <label for="block-anchor-id" class="form-label">Anchor ID</label>
            <input
              id="block-anchor-id"
              type="text"
              class="form-input"
              value={selectedBlock.advanced?.anchorId ?? ''}
              oninput={(e) =>
                updateAdvanced({
                  ...selectedBlock.advanced,
                  anchorId: (e.target as HTMLInputElement).value,
                })}
            />
          </div>
          <div class="form-group">
            <label for="block-custom-class" class="form-label">Custom CSS Classes</label>
            <input
              id="block-custom-class"
              type="text"
              class="form-input"
              value={selectedBlock.advanced?.customClass ?? ''}
              oninput={(e) =>
                updateAdvanced({
                  ...selectedBlock.advanced,
                  customClass: (e.target as HTMLInputElement).value,
                })}
            />
          </div>
          <button
            type="button"
            class="properties-panel__btn-delete"
            onclick={() => store.removeBlock(selectedBlock.id)}
          >
            Delete Block
          </button>
        </div>
      {/if}
    </div>
  {/if}
</aside>

<style>
  .properties-panel {
    width: 320px;
    background: #ffffff;
    border-left: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    overflow-y: auto;
  }

  .properties-panel__empty {
    padding: 2rem 1rem;
    text-align: center;
    color: #94a3b8;
    font-size: 0.875rem;
  }

  .properties-panel__tabs {
    display: flex;
    border-bottom: 1px solid #e2e8f0;
    background: #f8fafc;
  }

  .properties-panel__tab {
    flex: 1;
    min-height: 44px;
    border: none;
    background: transparent;
    font-size: 0.8125rem;
    font-weight: 500;
    color: #64748b;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: all 0.15s ease;
  }

  .properties-panel__tab:hover {
    color: #1e293b;
  }

  .properties-panel__tab.is-active {
    color: #2563eb;
    border-bottom-color: #2563eb;
    background: #ffffff;
  }

  .properties-panel__body {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .properties-panel__section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .form-label {
    font-size: 0.8125rem;
    font-weight: 500;
    color: #374151;
  }

  .form-input {
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    font-size: 0.875rem;
    border: 1px solid #d1d5db;
    border-radius: 0.25rem;
  }

  .properties-panel__btn-delete {
    margin-top: 1rem;
    min-height: 44px;
    background: #ef4444;
    color: #ffffff;
    border: none;
    border-radius: 0.25rem;
    font-weight: 500;
    cursor: pointer;
  }

  .properties-panel__btn-delete:hover {
    background: #dc2626;
  }
</style>

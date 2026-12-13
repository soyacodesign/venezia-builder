<script lang="ts">
  import { tick } from 'svelte';
  import type { EditorStore } from '../stores/editorStore.svelte';
  import type { SpacingValue, CssColor, TokenOrValue } from '../../core/types/styles';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { t } from '../i18n';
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
  const TAB_ORDER: Tab[] = ['content', 'style', 'advanced'];
  const TAB_LABELS = {
    content: 'properties.tabs.content',
    style: 'properties.tabs.style',
    advanced: 'properties.tabs.advanced',
  } as const;
  let currentTab: Tab = $state('content');

  const selectedBlock = $derived(store.selectedBlock);
  const blockSchema = $derived(selectedBlock ? getBlockSchema(selectedBlock.type) : undefined);

  async function handleTabKeydown(event: KeyboardEvent, tab: Tab): Promise<void> {
    const index = TAB_ORDER.indexOf(tab);
    let nextIndex: number;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_ORDER.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TAB_ORDER.length - 1;
    else return;

    event.preventDefault();
    const nextTab = TAB_ORDER[nextIndex];
    if (!nextTab) return;
    currentTab = nextTab;
    await tick();
    document.getElementById(`properties-tab-${nextTab}`)?.focus();
  }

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

<aside class="properties-panel" aria-label={t('properties.panelLabel')}>
  {#if !selectedBlock}
    <div class="properties-panel__empty">
      <p>{t('properties.selectBlock')}</p>
    </div>
  {:else}
    <div class="properties-panel__tabs" role="tablist" aria-label={t('properties.panelLabel')}>
      {#each TAB_ORDER as tab (tab)}
        <button
          type="button"
          role="tab"
          id={`properties-tab-${tab}`}
          class="properties-panel__tab"
          class:is-active={currentTab === tab}
          aria-selected={currentTab === tab}
          aria-controls={`properties-panel-${tab}`}
          tabindex={currentTab === tab ? 0 : -1}
          onclick={() => (currentTab = tab)}
          onkeydown={(event) => handleTabKeydown(event, tab)}
        >
          {t(TAB_LABELS[tab])}
        </button>
      {/each}
    </div>

    <div
      class="properties-panel__body"
      role="tabpanel"
      id={`properties-panel-${currentTab}`}
      aria-labelledby={`properties-tab-${currentTab}`}
      tabindex="0"
    >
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
            <p>{t('properties.noEditor')}</p>
          {/if}
        </div>
      {:else if currentTab === 'style'}
        <div class="properties-panel__section">
          <ColorControl
            label={t('properties.backgroundColor')}
            {...selectedBlock.styles?.backgroundColor
              ? { value: selectedBlock.styles.backgroundColor }
              : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) =>
              updateStyles({ ...selectedBlock.styles, backgroundColor: val })}
          />
          <ColorControl
            label={t('properties.textColor')}
            {...selectedBlock.styles?.color ? { value: selectedBlock.styles.color } : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) =>
              updateStyles({ ...selectedBlock.styles, color: val })}
          />
          <SpacingControl
            label={t('properties.padding')}
            {...selectedBlock.styles?.padding ? { value: selectedBlock.styles.padding } : {}}
            onchange={(val: SpacingValue) =>
              updateStyles({ ...selectedBlock.styles, padding: val })}
          />
        </div>
      {:else if currentTab === 'advanced'}
        <div class="properties-panel__section">
          <div class="form-group">
            <label for="block-anchor-id" class="form-label">{t('properties.anchorId')}</label>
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
            <label for="block-custom-class" class="form-label">{t('properties.customClass')}</label>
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
            {t('properties.deleteBlock')}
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

  .properties-panel__tab:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  @media (max-width: 1024px) {
    .properties-panel {
      width: 100%;
      border-left: none;
      border-top: 1px solid #e2e8f0;
      overflow-y: visible;
    }
  }
</style>

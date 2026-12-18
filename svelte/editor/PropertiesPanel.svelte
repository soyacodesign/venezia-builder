<script lang="ts">
  import { tick } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import type { EditorStore } from '../stores/editorStore.svelte';
  import type { Block } from '../../core/types/block';
  import type {
    SpacingValue,
    CssColor,
    TokenOrValue,
    Shadow,
    StyleProps,
    TransitionEasing,
    TransitionProps,
  } from '../../core/types/styles';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { getBlockEditor } from '../blocks/registry';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';
  import { validationMessage } from '../i18n/validation';
  import HeroEditor from '../blocks/hero/editor/HeroEditor.svelte';
  import FeaturesEditor from '../blocks/features/editor/FeaturesEditor.svelte';
  import ContainerEditor from '../blocks/container/editor/ContainerEditor.svelte';
  import HeadingEditor from '../blocks/heading/editor/HeadingEditor.svelte';
  import ColorControl from '../controls/ColorControl.svelte';
  import SpacingControl from '../controls/SpacingControl.svelte';
  import TypographyControl from '../controls/TypographyControl.svelte';
  import BorderControl from '../controls/BorderControl.svelte';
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
  let styleMode = $state<'base' | 'hover'>('base');
  let lastBlockId: string | null = null;

  const selectedBlock = $derived(store.selectedBlock);
  const blockSchema = $derived(selectedBlock ? getBlockSchema(selectedBlock.type) : undefined);
  const customEditor = $derived(selectedBlock ? getBlockEditor(selectedBlock.type) : undefined);
  const selectedBlockLabel = $derived(
    selectedBlock
      ? translateBlockLabel(getBlockSchema(selectedBlock.type)?.label ?? selectedBlock.type)
      : '',
  );
  const activeStyles = $derived.by((): StyleProps => {
    if (!selectedBlock) return {};
    if (styleMode === 'hover') return store.effectiveHoverStyles(selectedBlock);
    return store.effectiveStyles(selectedBlock);
  });

  $effect(() => {
    const id = selectedBlock?.id ?? null;
    if (id !== lastBlockId) {
      lastBlockId = id;
      styleMode = 'base';
    }
  });
  function findBlockPath(blocks: Block[], id: string, base = 'blocks'): string | null {
    const index = blocks.findIndex((block) => block.id === id);
    if (index >= 0) return `${base}[${index}]`;
    for (let childIndex = 0; childIndex < blocks.length; childIndex += 1) {
      const children = blocks[childIndex]?.children;
      if (!children?.length) continue;
      const found = findBlockPath(children, id, `${base}[${childIndex}].children`);
      if (found) return found;
    }
    return null;
  }

  const selectedBlockPath = $derived(
    selectedBlock ? findBlockPath(store.currentPage.blocks, selectedBlock.id) : null,
  );
  const fieldErrors = $derived.by(() => {
    const errors = new SvelteMap<string, string>();
    if (!selectedBlockPath) return errors;

    const prefix = `${selectedBlockPath}.content.`;
    for (const issue of store.validationIssues) {
      if (!issue.path.startsWith(prefix)) continue;
      const fieldPath = issue.path.slice(prefix.length);
      if (!fieldPath || errors.has(fieldPath)) continue;
      errors.set(fieldPath, validationMessage(issue.code));
    }
    return errors;
  });
  const fieldErrorCount = $derived(fieldErrors.size);
  const customCssError = $derived.by(() => {
    if (!selectedBlockPath) return '';
    const issue = store.validationIssues.find(
      (entry) => entry.path === `${selectedBlockPath}.customCss`,
    );
    return issue ? validationMessage(issue.code) : '';
  });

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
    if (styleMode === 'hover') {
      store.updateBlockHoverStyles(selectedBlock.id, newStyles);
    } else {
      store.updateBlockStyles(selectedBlock.id, newStyles);
    }
  }

  function updateAdvanced(newAdvanced: Record<string, unknown>) {
    if (!selectedBlock) return;
    store.updateBlockAdvanced(selectedBlock.id, newAdvanced);
  }

  function updateVisibility(patch: { hideOnTablet?: boolean; hideOnMobile?: boolean }) {
    if (!selectedBlock) return;
    updateAdvanced({
      ...selectedBlock.advanced,
      visibility: { ...selectedBlock.advanced?.visibility, ...patch },
    });
  }

  function updateAnimation(value: string) {
    if (!selectedBlock) return;
    updateAdvanced({
      ...selectedBlock.advanced,
      animation: value as 'none' | 'fade-up' | 'fade-in',
    });
  }

  function currentTransition(): TransitionProps {
    return activeStyles.transition ?? { duration: 200, easing: 'ease', delay: 0 };
  }

  function updateTransition(patch: Partial<TransitionProps>): void {
    updateStyles({ transition: { ...currentTransition(), ...patch } });
  }

  function currentGradient() {
    const colors = store.settings.colors;
    const firstToken = colors[0]?.id ?? 'primary';
    const secondToken = colors[1]?.id ?? firstToken;
    return (
      activeStyles.gradient ?? {
        from: { source: 'global' as const, tokenId: firstToken },
        to: { source: 'global' as const, tokenId: secondToken },
        angle: 135,
      }
    );
  }
</script>

<aside class="properties-panel" aria-label={t('properties.panelLabel')}>
  {#if !selectedBlock}
    <div class="properties-panel__empty">
      <p>{t('properties.selectBlock')}</p>
    </div>
  {:else}
    <header class="properties-panel__header">
      <h2 class="properties-panel__title">
        {t('properties.editBlock', { type: selectedBlockLabel })}
      </h2>
    </header>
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
          {#if fieldErrorCount > 0}
            <p class="properties-panel__error" role="alert">
              {t('validation.summary', { count: fieldErrorCount })}
            </p>
          {/if}
          {#if selectedBlock.type === 'container'}
            <ContainerEditor
              content={selectedBlock.content}
              onchange={updateContent}
              device={store.device}
            />
            <p class="properties-panel__hint">{t('properties.containerHint')}</p>
          {:else if selectedBlock.type === 'hero'}
            <HeroEditor
              content={selectedBlock.content}
              onchange={updateContent}
              errors={fieldErrors}
            />
          {:else if selectedBlock.type === 'features'}
            <FeaturesEditor
              content={selectedBlock.content}
              onchange={updateContent}
              errors={fieldErrors}
            />
          {:else if selectedBlock.type === 'heading'}
            <HeadingEditor
              content={selectedBlock.content}
              onchange={updateContent}
              errors={fieldErrors}
            />
          {:else if customEditor}
            {@const CustomEditor = customEditor}
            <CustomEditor
              content={selectedBlock.content}
              onchange={updateContent}
              errors={fieldErrors}
            />
          {:else if blockSchema}
            {#each blockSchema.properties as property (property.name)}
              {@const rawValue = selectedBlock.content[property.name]}
              {#if property.type === 'repeater'}
                <SchemaRepeater
                  {property}
                  items={Array.isArray(rawValue)
                    ? (rawValue as Array<Record<string, unknown>>)
                    : []}
                  errors={fieldErrors}
                  onchange={(items) => updateContent({ [property.name]: items })}
                />
              {:else}
                <SchemaField
                  {property}
                  value={rawValue}
                  error={fieldErrors.get(property.name)}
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
          <div class="style-mode" role="group" aria-label={t('properties.styleMode')}>
            <button
              type="button"
              class="style-mode__btn"
              class:is-active={styleMode === 'base'}
              aria-pressed={styleMode === 'base'}
              onclick={() => (styleMode = 'base')}
            >
              {t('properties.styleNormal')}
            </button>
            <button
              type="button"
              class="style-mode__btn"
              class:is-active={styleMode === 'hover'}
              aria-pressed={styleMode === 'hover'}
              onclick={() => (styleMode = 'hover')}
            >
              {t('properties.styleHover')}
            </button>
          </div>
          {#if styleMode === 'hover'}
            <p class="properties-panel__hint">{t('properties.hoverHint')}</p>
          {/if}
          <ColorControl
            label={t('properties.backgroundColor')}
            {...activeStyles.backgroundColor ? { value: activeStyles.backgroundColor } : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) => updateStyles({ backgroundColor: val })}
          />
          <ColorControl
            label={t('properties.textColor')}
            {...activeStyles.color ? { value: activeStyles.color } : {}}
            settings={store.settings}
            onchange={(val: TokenOrValue<CssColor>) => updateStyles({ color: val })}
          />
          {#if styleMode === 'base'}
            <SpacingControl
              label={t('properties.padding')}
              {...activeStyles.padding ? { value: activeStyles.padding } : {}}
              onchange={(val: SpacingValue) => updateStyles({ padding: val })}
            />
            <SpacingControl
              label={t('properties.margin')}
              {...activeStyles.margin ? { value: activeStyles.margin } : {}}
              onchange={(val: SpacingValue) => updateStyles({ margin: val })}
            />
            <TypographyControl
              label={t('properties.typography')}
              {...activeStyles.typography ? { value: activeStyles.typography } : {}}
              settings={store.settings}
              onchange={(val) => updateStyles({ typography: val })}
            />
            <fieldset class="style-fieldset">
              <legend>{t('properties.transition')}</legend>
              <div class="form-group">
                <label class="form-label" for="block-transition-duration"
                  >{t('properties.transitionDuration')}</label
                >
                <input
                  id="block-transition-duration"
                  type="number"
                  min="0"
                  max="5000"
                  step="50"
                  class="form-input"
                  value={currentTransition().duration}
                  onchange={(e) => {
                    const raw = Number(e.currentTarget.value);
                    updateTransition({
                      duration: Number.isFinite(raw) ? Math.min(5000, Math.max(0, raw)) : 0,
                    });
                  }}
                />
              </div>
              <div class="form-group">
                <label class="form-label" for="block-transition-easing"
                  >{t('properties.transitionEasing')}</label
                >
                <select
                  id="block-transition-easing"
                  class="form-input"
                  value={currentTransition().easing}
                  onchange={(e) =>
                    updateTransition({ easing: e.currentTarget.value as TransitionEasing })}
                >
                  <option value="ease">ease</option>
                  <option value="linear">linear</option>
                  <option value="ease-in">ease-in</option>
                  <option value="ease-out">ease-out</option>
                  <option value="ease-in-out">ease-in-out</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="block-transition-delay"
                  >{t('properties.transitionDelay')}</label
                >
                <input
                  id="block-transition-delay"
                  type="number"
                  min="0"
                  max="5000"
                  step="50"
                  class="form-input"
                  value={currentTransition().delay ?? 0}
                  onchange={(e) => {
                    const raw = Number(e.currentTarget.value);
                    updateTransition({
                      delay: Number.isFinite(raw) ? Math.min(5000, Math.max(0, raw)) : 0,
                    });
                  }}
                />
              </div>
              {#if activeStyles.transition}
                <button
                  type="button"
                  class="properties-panel__btn-secondary"
                  onclick={() => updateStyles({ transition: undefined })}
                >
                  {t('properties.clearTransition')}
                </button>
              {/if}
            </fieldset>
          {/if}
          <BorderControl
            label={t('properties.border')}
            {...activeStyles.border ? { value: activeStyles.border } : {}}
            settings={store.settings}
            onchange={(val) => updateStyles({ border: val })}
          />
          <div class="form-group">
            <label class="form-label" for="block-border-radius"
              >{t('properties.borderRadius')}</label
            >
            <input
              id="block-border-radius"
              type="text"
              class="form-input"
              value={activeStyles.borderRadius ?? ''}
              placeholder="0.375rem"
              onchange={(e) =>
                updateStyles({ borderRadius: e.currentTarget.value.trim() || '0px' })}
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="block-shadow">{t('properties.shadow')}</label>
            <select
              id="block-shadow"
              class="form-input"
              value={activeStyles.shadow ?? 'none'}
              onchange={(e) => updateStyles({ shadow: e.currentTarget.value as Shadow })}
            >
              <option value="none">{t('properties.shadow.none')}</option>
              <option value="sm">{t('properties.shadow.sm')}</option>
              <option value="md">{t('properties.shadow.md')}</option>
              <option value="lg">{t('properties.shadow.lg')}</option>
              <option value="custom">{t('properties.shadow.custom')}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="block-opacity">{t('properties.opacity')}</label>
            <input
              id="block-opacity"
              type="number"
              min="0"
              max="1"
              step="0.1"
              class="form-input"
              value={activeStyles.opacity ?? 1}
              onchange={(e) => {
                const raw = e.currentTarget.value;
                const value = raw === '' ? 1 : Number(raw);
                updateStyles({
                  opacity: Math.min(1, Math.max(0, Number.isFinite(value) ? value : 1)),
                });
              }}
            />
          </div>
          <fieldset class="style-fieldset">
            <legend>{t('properties.gradient')}</legend>
            <ColorControl
              label={t('properties.gradientFrom')}
              {...activeStyles.gradient?.from ? { value: activeStyles.gradient.from } : {}}
              settings={store.settings}
              onchange={(val: TokenOrValue<CssColor>) =>
                updateStyles({ gradient: { ...currentGradient(), from: val } })}
            />
            <ColorControl
              label={t('properties.gradientTo')}
              {...activeStyles.gradient?.to ? { value: activeStyles.gradient.to } : {}}
              settings={store.settings}
              onchange={(val: TokenOrValue<CssColor>) =>
                updateStyles({ gradient: { ...currentGradient(), to: val } })}
            />
            <div class="form-group">
              <label class="form-label" for="block-gradient-angle">
                {t('properties.gradientAngle')}
              </label>
              <input
                id="block-gradient-angle"
                type="number"
                min="0"
                max="360"
                class="form-input"
                value={activeStyles.gradient?.angle ?? 135}
                onchange={(e) => {
                  const value = Number(e.currentTarget.value);
                  updateStyles({
                    gradient: {
                      ...currentGradient(),
                      angle: Math.min(360, Math.max(0, Number.isFinite(value) ? value : 0)),
                    },
                  });
                }}
              />
            </div>
            {#if activeStyles.gradient}
              <button
                type="button"
                class="properties-panel__btn-secondary"
                onclick={() => updateStyles({ gradient: undefined })}
              >
                {t('properties.clearGradient')}
              </button>
            {/if}
          </fieldset>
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
          <div class="form-group">
            <label for="block-custom-css" class="form-label">{t('properties.customCss')}</label>
            <textarea
              id="block-custom-css"
              class="form-input"
              rows="4"
              spellcheck="false"
              placeholder={t('properties.customCssPlaceholder')}
              aria-describedby="block-custom-css-hint"
              aria-invalid={customCssError ? 'true' : undefined}
              value={selectedBlock.customCss ?? ''}
              oninput={(e) =>
                store.updateBlockCustomCss(
                  selectedBlock.id,
                  (e.target as HTMLTextAreaElement).value,
                )}></textarea>
            <p id="block-custom-css-hint" class="properties-panel__hint">
              {t('properties.customCssHint')}
            </p>
            {#if customCssError}
              <p class="properties-panel__error" role="alert">{customCssError}</p>
            {/if}
          </div>
          <fieldset class="style-fieldset">
            <legend>{t('properties.visibility')}</legend>
            <label class="checkbox-field" for="block-hide-tablet">
              <input
                id="block-hide-tablet"
                type="checkbox"
                checked={selectedBlock.advanced?.visibility?.hideOnTablet ?? false}
                onchange={(e) => updateVisibility({ hideOnTablet: e.currentTarget.checked })}
              />
              <span>{t('properties.hideOnTablet')}</span>
            </label>
            <label class="checkbox-field" for="block-hide-mobile">
              <input
                id="block-hide-mobile"
                type="checkbox"
                checked={selectedBlock.advanced?.visibility?.hideOnMobile ?? false}
                onchange={(e) => updateVisibility({ hideOnMobile: e.currentTarget.checked })}
              />
              <span>{t('properties.hideOnMobile')}</span>
            </label>
          </fieldset>
          <div class="form-group">
            <label for="block-animation" class="form-label">{t('properties.animation')}</label>
            <select
              id="block-animation"
              class="form-input"
              value={selectedBlock.advanced?.animation ?? 'none'}
              onchange={(e) => updateAnimation(e.currentTarget.value)}
            >
              <option value="none">{t('properties.animation.none')}</option>
              <option value="fade-up">{t('properties.animation.fadeUp')}</option>
              <option value="fade-in">{t('properties.animation.fadeIn')}</option>
            </select>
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
    width: 100%;
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    border-left: none;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    overflow-y: auto;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .properties-panel__empty {
    padding: 2rem 1rem;
    text-align: center;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-sm);
  }

  .properties-panel__header {
    display: flex;
    align-items: center;
    min-height: var(--vz-editor-topbar-height);
    padding: 0.5rem 1rem;
    background: var(--vz-editor-bg-topbar);
    border-bottom: 1px solid var(--vz-editor-divider);
    flex-shrink: 0;
  }

  .properties-panel__title {
    margin: 0;
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-md);
    font-weight: 600;
  }

  .properties-panel__tabs {
    display: flex;
    border-bottom: 1px solid var(--vz-editor-divider);
    background: var(--vz-editor-bg-panel);
    flex-shrink: 0;
  }

  .properties-panel__tab {
    flex: 1;
    min-height: var(--vz-editor-control-height);
    border: none;
    background: transparent;
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
    font-weight: 500;
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition:
      color 0.15s ease,
      background-color 0.15s ease;
  }

  .properties-panel__tab:hover:not(.is-active) {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .properties-panel__tab.is-active {
    color: var(--vz-editor-accent-fg);
    border-bottom-color: var(--vz-editor-primary);
  }

  .properties-panel__body {
    padding: var(--vz-editor-panel-padding);
    display: flex;
    flex-direction: column;
    gap: var(--vz-editor-control-gap);
  }

  .properties-panel__section {
    display: flex;
    flex-direction: column;
    gap: var(--vz-editor-control-gap);
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .form-label {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    line-height: 1.43;
    color: var(--vz-editor-text-secondary);
  }

  .form-input {
    min-height: var(--vz-editor-control-height);
    padding: 0 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
  }

  .form-input::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .form-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .form-input:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .form-input:disabled {
    background: var(--vz-editor-bg-disabled);
    color: var(--vz-editor-text-disabled);
    cursor: not-allowed;
  }

  textarea.form-input {
    min-height: 96px;
    padding: 0.375rem 0.5rem;
    resize: vertical;
  }

  .form-input[aria-invalid='true'] {
    border-color: var(--vz-editor-error);
  }

  .style-mode {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.25rem;
    padding: 0.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .style-mode__btn {
    min-height: 32px;
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    color: var(--vz-editor-text-secondary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    cursor: pointer;
  }

  .style-mode__btn:hover:not(.is-active) {
    background: var(--vz-editor-bg-hover);
    color: var(--vz-editor-text-primary);
  }

  .style-mode__btn.is-active {
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
  }

  .style-fieldset {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
  }

  .style-fieldset legend {
    padding: 0 0.25rem;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .checkbox-field {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 36px;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    cursor: pointer;
  }

  .checkbox-field input {
    width: 16px;
    height: 16px;
    accent-color: var(--vz-editor-primary);
  }

  .properties-panel__btn-secondary {
    min-height: var(--vz-editor-control-height);
    padding: 0 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    cursor: pointer;
  }

  .properties-panel__btn-secondary:hover {
    background: var(--vz-editor-bg-selected);
  }

  .properties-panel__btn-delete {
    margin-top: 0.5rem;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.75rem;
    background: var(--vz-editor-error);
    color: var(--vz-editor-on-error);
    border: none;
    border-radius: var(--vz-editor-radius-sm);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    cursor: pointer;
  }

  .properties-panel__btn-delete:hover {
    background: var(--vz-editor-error-hover);
  }

  .properties-panel__error {
    margin: 0;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
  }

  .properties-panel__hint {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
    line-height: 1.5;
  }

  @media (max-width: 1024px) {
    .properties-panel {
      width: 100%;
      border-left: none;
      border-top: 1px solid var(--vz-editor-divider);
      overflow-y: visible;
    }
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .properties-panel__body {
      padding: 1rem;
      gap: 1rem;
    }

    .properties-panel__section {
      gap: 1rem;
    }

    .form-label {
      font-size: var(--vz-editor-font-size-sm);
    }

    .form-input {
      min-height: 44px;
      padding: 0 0.5rem;
      font-size: var(--vz-editor-font-size-md);
    }

    .style-mode__btn {
      min-height: 44px;
      font-size: var(--vz-editor-font-size-sm);
    }

    .style-fieldset {
      gap: 0.75rem;
      padding: 0.75rem;
    }

    .style-fieldset legend {
      font-size: var(--vz-editor-font-size-sm);
    }

    .checkbox-field {
      min-height: 44px;
      font-size: var(--vz-editor-font-size-sm);
    }

    .properties-panel__btn-secondary,
    .properties-panel__btn-delete {
      min-height: 44px;
      font-size: var(--vz-editor-font-size-sm);
    }

    .properties-panel__btn-delete {
      margin-top: 1rem;
    }

    .properties-panel__hint {
      font-size: var(--vz-editor-font-size-sm);
    }
  }
</style>

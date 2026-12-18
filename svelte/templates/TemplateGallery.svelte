<script lang="ts">
  import type { SavedPage, ValidatedPage } from '../../core/types/page';
  import type { Block } from '../../core/types/block';
  import { validatePage } from '../../core/validators/validatePage';
  import { compileBlockCss, compileGlobalCss } from '../../core/compiler/css';
  import { applySiteTheme, compileSiteThemeCss, type SiteTheme } from '../../core/theme/siteTheme';
  import { flattenBlocks } from '../../core/page/flattenBlocks';
  import { t } from '../i18n';
  import { blockTemplates, type BlockTemplate } from './registry';
  import { deleteCustomTemplate, loadCustomTemplates, saveCustomTemplate } from './customTemplates';
  import {
    exportPageJson,
    importPageJson,
    MAX_PAGE_JSON_BYTES,
    PageJsonTooLargeError,
  } from './pageJson';
  import TemplatePreview from './TemplatePreview.svelte';
  import { getExtensionBlockCss } from '../blocks/cssRegistry';

  interface Props {
    open: boolean;
    onclose: () => void;
    onapply: (page: SavedPage) => void;
    currentPage?: SavedPage;
    siteTheme?: SiteTheme | null | undefined;
  }

  let { open, onclose, onapply, currentPage, siteTheme = null }: Props = $props();
  const uid = $props.id();
  let selectedId = $state(blockTemplates[0]?.id ?? '');
  let previewStyle: HTMLStyleElement | null = null;
  let customTemplates = $state<BlockTemplate[]>([]);
  let newTemplateName = $state('');
  let actionError = $state<string | null>(null);
  let fileInput: HTMLInputElement | undefined = $state();

  const allTemplates = $derived([...blockTemplates, ...customTemplates]);
  const selectedTemplate = $derived(allTemplates.find((template) => template.id === selectedId));
  const preview = $derived.by((): { page: ValidatedPage | null; error: string | null } => {
    if (!open || !selectedTemplate) return { page: null, error: null };
    try {
      return { page: validatePage(selectedTemplate.page), error: null };
    } catch (err: unknown) {
      return {
        page: null,
        error: err instanceof Error ? err.message : t('templates.error'),
      };
    }
  });

  function templateName(template: BlockTemplate): string {
    return template.name ?? (template.nameKey ? t(template.nameKey) : template.id);
  }

  function templateDescription(template: BlockTemplate): string {
    return template.description ?? (template.descriptionKey ? t(template.descriptionKey) : '');
  }

  $effect(() => {
    if (open) customTemplates = loadCustomTemplates();
  });

  $effect(() => {
    if (open && !allTemplates.some((template) => template.id === selectedId)) {
      selectedId = allTemplates[0]?.id ?? '';
    }
  });

  function prefixIds(blocks: Block[], prefix: string): Block[] {
    return blocks.map((block) => ({
      ...block,
      id: `${prefix}${block.id}`,
      ...(block.children ? { children: prefixIds(block.children, prefix) } : {}),
    }));
  }

  // Preview IDs are namespaced so the modal never duplicates IDs from the
  // editor canvas. Applying the template uses the original page.
  const previewBlocks = $derived(preview.page ? prefixIds(preview.page.blocks, 'preview_') : []);

  $effect(() => {
    if (!open || !preview.page) {
      previewStyle?.remove();
      previewStyle = null;
      return;
    }

    const settings = siteTheme
      ? applySiteTheme(preview.page.globalSettings, siteTheme)
      : preview.page.globalSettings;
    const globalCss = compileGlobalCss(settings).replaceAll(':root', ':scope');
    const themeCss = siteTheme
      ? compileSiteThemeCss(settings, siteTheme).replaceAll(':root', ':scope')
      : '';
    const blockCss = flattenBlocks(previewBlocks)
      .map((block) =>
        compileBlockCss(
          block.id,
          block.styles ?? {},
          settings.layout.breakpoints,
          settings,
          block.responsive,
          block.customCss,
        ),
      )
      .filter((css) => css.trim().length > 0);
    const extensionCss = getExtensionBlockCss(
      flattenBlocks(previewBlocks).map((block) => block.type),
    );
    const css = [
      '@scope (.template-preview) {',
      globalCss,
      themeCss,
      extensionCss,
      ...blockCss,
      '}',
    ]
      .filter((part) => part.trim().length > 0)
      .join('\n');

    if (!previewStyle) {
      previewStyle = document.createElement('style');
      document.head.appendChild(previewStyle);
    }
    previewStyle.textContent = css;

    return () => {
      previewStyle?.remove();
      previewStyle = null;
    };
  });

  function applyTemplate(): void {
    if (!preview.page) return;
    onapply(preview.page);
    onclose();
  }

  function handleSaveCurrent(event: SubmitEvent): void {
    event.preventDefault();
    actionError = null;
    const name = newTemplateName.trim();
    if (!name) {
      actionError = t('templates.errorName');
      return;
    }
    if (!currentPage) return;
    try {
      const validated = validatePage(currentPage);
      const saved = saveCustomTemplate(name, validated);
      if (!saved) {
        actionError = t('templates.errorSave');
        return;
      }
      customTemplates = loadCustomTemplates();
      selectedId = saved.id;
      newTemplateName = '';
    } catch {
      actionError = t('templates.errorSave');
    }
  }

  function removeCustomTemplate(id: string): void {
    actionError = null;
    if (!deleteCustomTemplate(id)) {
      actionError = t('templates.errorSave');
      return;
    }
    customTemplates = loadCustomTemplates();
    if (selectedId === id) selectedId = allTemplates[0]?.id ?? '';
  }

  function handleExport(): void {
    if (!currentPage) return;
    actionError = null;
    try {
      const json = exportPageJson(currentPage);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'venezia-page.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      actionError = t('templates.errorExport');
    }
  }

  async function handleImportFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    actionError = null;
    try {
      if (file.size > MAX_PAGE_JSON_BYTES) {
        actionError = t('templates.errorImportTooLarge', { size: MAX_PAGE_JSON_BYTES / 1024 });
        return;
      }
      const text = await file.text();
      const page = importPageJson(text);
      onapply(page);
      onclose();
    } catch (err: unknown) {
      if (err instanceof PageJsonTooLargeError) {
        actionError = t('templates.errorImportTooLarge', { size: MAX_PAGE_JSON_BYTES / 1024 });
      } else {
        actionError = t('templates.errorImport');
      }
    } finally {
      input.value = '';
    }
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') onclose();
  }}
/>

{#if open}
  <div class="template-layer">
    <button
      type="button"
      class="template-backdrop"
      aria-label={t('templates.close')}
      onclick={onclose}
    ></button>
    <div class="template-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="template-header">
        <h2 id={`${uid}-title`}>{t('templates.title')}</h2>
        <button
          type="button"
          class="template-close"
          aria-label={t('templates.close')}
          onclick={onclose}
        >
          ×
        </button>
      </header>

      <div class="template-layout">
        <div class="template-sidebar">
          <form class="template-save" onsubmit={handleSaveCurrent}>
            <h3>{t('templates.saveTitle')}</h3>
            <label class="template-save-label" for={`${uid}-name`}>
              {t('templates.nameLabel')}
            </label>
            <input
              id={`${uid}-name`}
              type="text"
              bind:value={newTemplateName}
              placeholder={t('templates.namePlaceholder')}
              maxlength="80"
            />
            <button type="submit" class="template-secondary">{t('templates.save')}</button>
          </form>

          <div class="template-io">
            <button type="button" class="template-secondary" onclick={handleExport}>
              {t('templates.exportJson')}
            </button>
            <button type="button" class="template-secondary" onclick={() => fileInput?.click()}>
              {t('templates.importJson')}
            </button>
            <input
              bind:this={fileInput}
              type="file"
              accept="application/json,.json"
              class="template-file-input"
              onchange={handleImportFile}
            />
          </div>

          {#if actionError}
            <p class="template-error" role="alert">{actionError}</p>
          {/if}

          <ul class="template-list" aria-label={t('templates.listLabel')}>
            {#each allTemplates as template (template.id)}
              {@const blockCount = flattenBlocks(template.page.blocks).length}
              {@const name = templateName(template)}
              <li class="template-item">
                <button
                  type="button"
                  class="template-option"
                  class:is-active={template.id === selectedId}
                  aria-pressed={template.id === selectedId}
                  onclick={() => (selectedId = template.id)}
                >
                  <span class="template-option__badge">
                    {template.category === 'custom'
                      ? t('templates.custom')
                      : t('templates.builtin')}
                  </span>
                  <span class="template-option__name">{name}</span>
                  {#if templateDescription(template)}
                    <span class="template-option__desc">{templateDescription(template)}</span>
                  {/if}
                  <span class="template-option__meta">
                    {t('templates.blocks', { count: blockCount })}
                  </span>
                </button>
                {#if template.category === 'custom'}
                  <button
                    type="button"
                    class="template-delete"
                    aria-label={t('templates.delete', { name })}
                    title={t('templates.delete', { name })}
                    onclick={() => removeCustomTemplate(template.id)}
                  >
                    ×
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        </div>

        <div class="template-preview-pane">
          <h3 class="template-preview-heading">{t('templates.previewLabel')}</h3>
          {#if preview.error}
            <p class="template-error" role="alert">{preview.error}</p>
          {:else if preview.page}
            <div class="template-preview" data-testid="template-preview" inert>
              <TemplatePreview blocks={previewBlocks} />
            </div>
          {/if}
          <div class="template-actions">
            <p class="template-hint">{t('templates.applyHint')}</p>
            <button
              type="button"
              class="template-apply"
              disabled={!preview.page}
              onclick={applyTemplate}
            >
              {t('templates.apply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .template-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .template-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .template-dialog {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(1080px, 100%);
    max-height: min(820px, 92vh);
    padding: 1.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    color-scheme: dark;
  }

  .template-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .template-header h2 {
    margin: 0;
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .template-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .template-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .template-layout {
    display: grid;
    grid-template-columns: 300px minmax(0, 1fr);
    gap: 1rem;
    min-height: 0;
    flex: 1;
  }

  .template-sidebar {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-height: 0;
  }

  .template-save {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    flex-shrink: 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .template-save h3 {
    margin: 0;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 600;
    color: var(--vz-editor-text-primary);
  }

  .template-save-label {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .template-save input {
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
  }

  .template-save input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .template-io {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.375rem;
    flex-shrink: 0;
  }

  .template-file-input {
    display: none;
  }

  .template-secondary {
    min-height: 44px;
    padding: 0.375rem 0.625rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
  }

  .template-secondary:hover:not(:disabled) {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .template-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-y: auto;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .template-item {
    display: flex;
    align-items: stretch;
    gap: 0.25rem;
    flex-shrink: 0;
  }

  .template-option {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    text-align: left;
    cursor: pointer;
  }

  .template-option:hover {
    background: var(--vz-editor-bg-selected);
  }

  .template-option__badge {
    align-self: flex-start;
    padding: 0.0625rem 0.375rem;
    border-radius: 9999px;
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .template-delete {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    font-size: 1.125rem;
    cursor: pointer;
  }

  .template-delete:hover {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .template-option.is-active {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-info-surface);
  }

  .template-option__name {
    font-weight: 600;
    font-size: var(--vz-editor-font-size-md);
  }

  .template-option__desc,
  .template-option__meta {
    font-size: var(--vz-editor-font-size-xs);
    color: var(--vz-editor-text-tertiary);
    line-height: 1.4;
  }

  .template-preview-pane {
    display: flex;
    flex-direction: column;
    min-height: 0;
    gap: 0.75rem;
  }

  .template-preview-heading {
    margin: 0;
    font-size: var(--vz-editor-font-size-md);
    color: var(--vz-editor-text-secondary);
  }

  .template-preview {
    flex: 1;
    min-height: 240px;
    overflow: auto;
    padding: 1rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--sb-c-background, #ffffff);
  }

  .template-error {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-sm);
  }

  .template-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .template-hint {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
  }

  .template-apply {
    min-height: 44px;
    padding: 0.5rem 1rem;
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
    font-weight: 500;
    cursor: pointer;
  }

  .template-apply:hover:not(:disabled) {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .template-apply:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (max-width: 768px) {
    .template-layout {
      grid-template-columns: 1fr;
      overflow-y: auto;
    }

    .template-sidebar {
      min-height: auto;
    }

    .template-list {
      flex-direction: row;
      overflow-x: auto;
      overflow-y: visible;
    }

    .template-item {
      min-width: 220px;
      flex-shrink: 0;
    }

    .template-actions {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>

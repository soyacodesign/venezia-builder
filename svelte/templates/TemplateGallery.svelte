<script lang="ts">
  import type { SavedPage, ValidatedPage } from '../../core/types/page';
  import type { Block } from '../../core/types/block';
  import { validatePage } from '../../core/validators/validatePage';
  import { compileBlockCss, compileGlobalCss } from '../../core/compiler/css';
  import { flattenBlocks } from '../../core/page/flattenBlocks';
  import { t } from '../i18n';
  import { blockTemplates } from './registry';
  import TemplatePreview from './TemplatePreview.svelte';

  interface Props {
    open: boolean;
    onclose: () => void;
    onapply: (page: SavedPage) => void;
  }

  let { open, onclose, onapply }: Props = $props();
  const uid = $props.id();
  let selectedId = $state(blockTemplates[0]?.id ?? '');
  let previewStyle: HTMLStyleElement | null = null;

  const selectedTemplate = $derived(blockTemplates.find((template) => template.id === selectedId));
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

    const settings = preview.page.globalSettings;
    const globalCss = compileGlobalCss(settings).replaceAll(':root', ':scope');
    const blockCss = flattenBlocks(previewBlocks)
      .map((block) =>
        compileBlockCss(
          block.id,
          block.styles ?? {},
          settings.layout.breakpoints,
          settings,
          block.responsive,
        ),
      )
      .filter((css) => css.trim().length > 0);
    const css = [`@scope (.template-preview) {`, globalCss, ...blockCss, '}'].join('\n');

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
        <ul class="template-list" aria-label={t('templates.listLabel')}>
          {#each blockTemplates as template (template.id)}
            {@const blockCount = flattenBlocks(template.page.blocks).length}
            <li>
              <button
                type="button"
                class="template-option"
                class:is-active={template.id === selectedId}
                aria-pressed={template.id === selectedId}
                onclick={() => (selectedId = template.id)}
              >
                <span class="template-option__name">{t(template.nameKey)}</span>
                <span class="template-option__desc">{t(template.descriptionKey)}</span>
                <span class="template-option__meta">
                  {t('templates.blocks', { count: blockCount })}
                </span>
              </button>
            </li>
          {/each}
        </ul>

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
    background: rgb(15 23 42 / 0.6);
    cursor: pointer;
  }

  .template-dialog {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(1080px, 100%);
    max-height: min(820px, 92vh);
    padding: 1.25rem;
    border-radius: 0.5rem;
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 20px 40px rgb(15 23 42 / 0.3);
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
    font-size: 1.25rem;
  }

  .template-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    font-size: 1.25rem;
    cursor: pointer;
  }

  .template-layout {
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
    gap: 1rem;
    min-height: 0;
    flex: 1;
  }

  .template-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-y: auto;
  }

  .template-option {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    width: 100%;
    min-height: 44px;
    padding: 0.75rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    background: #f8fafc;
    color: #0f172a;
    text-align: left;
    cursor: pointer;
  }

  .template-option.is-active {
    border-color: #2563eb;
    background: #eff6ff;
  }

  .template-option__name {
    font-weight: 700;
    font-size: 0.875rem;
  }

  .template-option__desc,
  .template-option__meta {
    font-size: 0.75rem;
    color: #475569;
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
    font-size: 0.875rem;
    color: #334155;
  }

  .template-preview {
    flex: 1;
    min-height: 240px;
    overflow: auto;
    padding: 1rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    background: var(--sb-c-background, #ffffff);
  }

  .template-error {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid #fca5a5;
    border-radius: 0.375rem;
    background: #fef2f2;
    color: #b91c1c;
    font-size: 0.875rem;
  }

  .template-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .template-hint {
    margin: 0;
    color: #475569;
    font-size: 0.75rem;
  }

  .template-apply {
    min-height: 44px;
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 0.375rem;
    background: #1d4ed8;
    color: #ffffff;
    font-weight: 600;
    cursor: pointer;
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

    .template-list {
      flex-direction: row;
      overflow-x: auto;
      overflow-y: visible;
    }

    .template-option {
      min-width: 200px;
    }

    .template-actions {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>

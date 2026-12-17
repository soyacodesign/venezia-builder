<script lang="ts">
  import type { SavedPage } from '../../core/types/page';
  import type { SiteTheme } from '../../core/theme/siteTheme';
  import { t } from '../i18n';
  import { renderPreviewDocument } from './previewDocument';

  interface Props {
    page: SavedPage;
    device?: 'desktop' | 'tablet' | 'mobile';
    previewUrl?: string | undefined;
    title?: string | undefined;
    siteTheme?: SiteTheme | null | undefined;
  }

  let { page, device = 'desktop', previewUrl, title, siteTheme = null }: Props = $props();

  let srcdoc = $state('');

  const pageRevision = $derived(JSON.stringify(page));
  const themeRevision = $derived(JSON.stringify(siteTheme));

  $effect(() => {
    if (previewUrl !== undefined) {
      srcdoc = '';
      return;
    }
    if (pageRevision.length > 0 && themeRevision.length > 0) {
      srcdoc = renderPreviewDocument(page, siteTheme);
    }
  });

  const frameWidth = $derived.by(() => {
    const layout = page.globalSettings?.layout;
    const breakpoints = layout?.breakpoints;
    const mobileWidth = Math.min(390, breakpoints?.mobile ?? 480);
    const tabletWidth = breakpoints?.tablet ?? 768;
    const containerWidth = layout?.containerWidth ?? 1200;
    if (device === 'mobile') return mobileWidth;
    if (device === 'tablet') return tabletWidth;
    return Math.max(1200, containerWidth, tabletWidth + 1);
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  id="editor-preview"
  class="page-preview"
  role="group"
  aria-label={t('editor.preview.frameTitle')}
  tabindex="0"
>
  <iframe
    class={`preview-frame preview-frame--${device}`}
    style={`width: ${frameWidth}px`}
    title={title ?? t('editor.preview.frameTitle')}
    src={previewUrl}
    srcdoc={previewUrl ? undefined : srcdoc || undefined}
    sandbox=""
    referrerpolicy="no-referrer"
  ></iframe>
</div>

<style>
  .page-preview {
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: auto;
    box-sizing: border-box;
    padding: 1rem;
    background: #f1f5f9;
    display: flex;
    justify-content: safe center;
    align-items: stretch;
    scrollbar-width: thin;
    scrollbar-color: #94a3b8 transparent;
  }

  .page-preview::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  .page-preview::-webkit-scrollbar-track {
    background: transparent;
  }

  .page-preview::-webkit-scrollbar-thumb {
    border-radius: 9999px;
    background: #94a3b8;
  }

  .page-preview:focus {
    outline: none;
  }

  .page-preview:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  .preview-frame {
    flex: 0 0 auto;
    height: 100%;
    min-height: 70vh;
    align-self: stretch;
    border: 0;
    border-radius: var(--sb-border-radius, 4px);
    background: #ffffff;
    display: block;
  }

  @media (max-width: 1024px) {
    .page-preview {
      padding: 0.75rem;
    }
  }
</style>

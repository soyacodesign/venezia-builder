<script lang="ts">
  import type { SeoResult } from '../../core/types/seo';
  import { t } from '../i18n';

  interface Props {
    open: boolean;
    seo: SeoResult;
    onclose: () => void;
    onchange: (patch: Partial<SeoResult>) => void;
  }

  let { open, seo, onclose, onchange }: Props = $props();
  const uid = $props.id();

  const previewTitle = $derived(seo.title || t('seo.previewFallbackTitle'));
  const previewDescription = $derived(seo.description || t('seo.previewFallbackDescription'));
  const host = $derived.by(() => {
    if (!seo.canonical) return 'example.com';
    try {
      return new URL(seo.canonical).hostname;
    } catch {
      return 'example.com';
    }
  });
  const displayUrl = $derived(`https://${host}`);

  function updateOg(patch: Partial<SeoResult['og']>): void {
    onchange({ og: { ...seo.og, ...patch } });
  }
</script>

<svelte:window
  onkeydown={(event) => {
    if (open && event.key === 'Escape') onclose();
  }}
/>

{#if open}
  <div class="seo-layer">
    <button type="button" class="seo-backdrop" aria-label={t('seo.close')} onclick={onclose}
    ></button>
    <div class="seo-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
      <header class="seo-header">
        <h2 id={`${uid}-title`}>{t('seo.title')}</h2>
        <button type="button" class="seo-close" aria-label={t('seo.close')} onclick={onclose}>
          ×
        </button>
      </header>

      <div class="seo-layout">
        <form class="seo-form" onsubmit={(event) => event.preventDefault()}>
          <label class="seo-field" for={`${uid}-title-input`}>
            <span>{t('seo.pageTitle')}</span>
            <input
              id={`${uid}-title-input`}
              type="text"
              value={seo.title}
              maxlength="120"
              oninput={(event) => onchange({ title: event.currentTarget.value })}
            />
            <small>{seo.title.length} / 60</small>
          </label>

          <label class="seo-field" for={`${uid}-description`}>
            <span>{t('seo.description')}</span>
            <textarea
              id={`${uid}-description`}
              rows="3"
              value={seo.description}
              maxlength="300"
              oninput={(event) => onchange({ description: event.currentTarget.value })}></textarea>
            <small>{seo.description.length} / 160</small>
          </label>

          <label class="seo-field" for={`${uid}-canonical`}>
            <span>{t('seo.canonical')}</span>
            <input
              id={`${uid}-canonical`}
              type="url"
              value={seo.canonical ?? ''}
              placeholder="https://example.com/page"
              oninput={(event) => onchange({ canonical: event.currentTarget.value })}
            />
          </label>

          <label class="seo-field" for={`${uid}-language`}>
            <span>{t('seo.language')}</span>
            <input
              id={`${uid}-language`}
              type="text"
              value={seo.language ?? ''}
              placeholder="en"
              maxlength="5"
              oninput={(event) => onchange({ language: event.currentTarget.value })}
            />
          </label>

          <fieldset class="seo-fieldset">
            <legend>{t('seo.social')}</legend>
            <label class="seo-field" for={`${uid}-og-title`}>
              <span>{t('seo.ogTitle')}</span>
              <input
                id={`${uid}-og-title`}
                type="text"
                value={seo.og.title}
                maxlength="120"
                oninput={(event) => updateOg({ title: event.currentTarget.value })}
              />
            </label>
            <label class="seo-field" for={`${uid}-og-description`}>
              <span>{t('seo.ogDescription')}</span>
              <textarea
                id={`${uid}-og-description`}
                rows="2"
                value={seo.og.description}
                maxlength="300"
                oninput={(event) => updateOg({ description: event.currentTarget.value })}
              ></textarea>
            </label>
            <label class="seo-field" for={`${uid}-og-image`}>
              <span>{t('seo.ogImage')}</span>
              <input
                id={`${uid}-og-image`}
                type="url"
                value={seo.og.image ?? ''}
                placeholder="https://example.com/social.jpg"
                oninput={(event) => updateOg({ image: event.currentTarget.value })}
              />
            </label>
          </fieldset>
        </form>

        <div class="seo-previews">
          <section class="seo-preview-card" aria-label={t('seo.googlePreview')}>
            <h3>{t('seo.googlePreview')}</h3>
            <div class="google-result">
              <p class="google-url">{displayUrl}</p>
              <p class="google-title">{previewTitle}</p>
              <p class="google-description">{previewDescription}</p>
            </div>
          </section>

          <section class="seo-preview-card" aria-label={t('seo.whatsappPreview')}>
            <h3>{t('seo.whatsappPreview')}</h3>
            <div class="whatsapp-card">
              {#if seo.og.image}
                <img src={seo.og.image} alt="" loading="lazy" decoding="async" />
              {/if}
              <div class="whatsapp-copy">
                <p class="whatsapp-site">{host}</p>
                <p class="whatsapp-title">{seo.og.title || previewTitle}</p>
                <p class="whatsapp-description">
                  {seo.og.description || previewDescription}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .seo-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .seo-backdrop {
    position: absolute;
    inset: 0;
    border: none;
    background: var(--vz-editor-backdrop);
    cursor: pointer;
  }

  .seo-dialog {
    position: relative;
    width: min(960px, 100%);
    max-height: min(820px, 92vh);
    overflow-y: auto;
    padding: 1.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-lg);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    box-shadow: var(--vz-editor-shadow-popover);
    color-scheme: dark;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .seo-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .seo-header h2 {
    margin: 0;
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
  }

  .seo-close {
    min-width: 44px;
    min-height: 44px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font-size: 1.25rem;
    cursor: pointer;
  }

  .seo-close:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-primary);
  }

  .seo-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.25rem;
  }

  .seo-form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .seo-field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .seo-field input,
  .seo-field textarea {
    min-height: 44px;
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 400;
  }

  .seo-field input::placeholder,
  .seo-field textarea::placeholder {
    color: var(--vz-editor-text-placeholder);
  }

  .seo-field input:focus,
  .seo-field textarea:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .seo-field input:focus-visible,
  .seo-field textarea:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .seo-field textarea {
    resize: vertical;
  }

  .seo-field small {
    color: var(--vz-editor-text-tertiary);
    font-weight: 400;
  }

  .seo-fieldset {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin: 0.5rem 0 0;
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
  }

  .seo-fieldset legend {
    padding: 0 0.25rem;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .seo-previews {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .seo-preview-card {
    padding: 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
  }

  .seo-preview-card h3 {
    margin: 0 0 0.5rem;
    font-size: var(--vz-editor-font-size-xs);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--vz-editor-text-tertiary);
  }

  .google-result {
    padding: 0.75rem;
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-preview-bg);
  }

  .google-url {
    margin: 0 0 0.125rem;
    color: var(--vz-editor-preview-text);
    font-size: var(--vz-editor-font-size-xs);
    overflow-wrap: anywhere;
  }

  .google-title {
    margin: 0 0 0.125rem;
    color: var(--vz-editor-preview-link);
    font-size: 1rem;
    line-height: 1.3;
  }

  .google-description {
    margin: 0;
    color: var(--vz-editor-preview-muted);
    font-size: var(--vz-editor-font-size-sm);
    line-height: 1.4;
  }

  .whatsapp-card {
    overflow: hidden;
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-preview-bg);
  }

  .whatsapp-card img {
    display: block;
    width: 100%;
    height: 140px;
    object-fit: cover;
  }

  .whatsapp-copy {
    padding: 0.625rem;
  }

  .whatsapp-site {
    margin: 0;
    color: var(--vz-editor-preview-chat-meta);
    font-size: 0.6875rem;
    text-transform: uppercase;
  }

  .whatsapp-title {
    margin: 0.125rem 0;
    color: var(--vz-editor-preview-chat-text);
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .whatsapp-description {
    margin: 0;
    color: var(--vz-editor-preview-chat-meta);
    font-size: var(--vz-editor-font-size-sm);
    line-height: 1.4;
  }

  @media (max-width: 768px) {
    .seo-layout {
      grid-template-columns: 1fr;
    }
  }
</style>

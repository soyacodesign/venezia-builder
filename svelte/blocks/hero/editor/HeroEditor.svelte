<script lang="ts">
  import { t } from '../../../i18n';

  export interface HeroContent {
    title?: string;
    subtitle?: string;
    ctaText?: string;
    ctaUrl?: string;
    [key: string]: unknown;
  }

  interface Props {
    content: HeroContent;
    onchange: (updated: HeroContent) => void;
    errors?: ReadonlyMap<string, string>;
  }

  let { content, onchange, errors }: Props = $props();

  function updateField<K extends keyof HeroContent>(field: K, value: string): void {
    onchange({
      ...content,
      [field]: value,
    });
  }
</script>

<div class="hero-editor">
  <div class="form-group">
    <label class="form-label" for="hero-title-input">{t('blocks.hero.title')}</label>
    <input
      id="hero-title-input"
      type="text"
      class="form-control"
      value={content.title ?? ''}
      oninput={(e) => updateField('title', e.currentTarget.value)}
      placeholder={t('blocks.hero.titlePlaceholder')}
      aria-invalid={errors?.get('title') ? 'true' : undefined}
      aria-describedby={errors?.get('title') ? 'hero-title-error' : undefined}
    />
    {#if errors?.get('title')}
      <p id="hero-title-error" class="field-error" role="alert">{errors.get('title')}</p>
    {/if}
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-subtitle-input">{t('blocks.hero.subtitle')}</label>
    <textarea
      id="hero-subtitle-input"
      class="form-control form-textarea"
      value={content.subtitle ?? ''}
      oninput={(e) => updateField('subtitle', e.currentTarget.value)}
      placeholder={t('blocks.hero.subtitlePlaceholder')}
      rows="3"
      aria-invalid={errors?.get('subtitle') ? 'true' : undefined}
      aria-describedby={errors?.get('subtitle') ? 'hero-subtitle-error' : undefined}></textarea>
    {#if errors?.get('subtitle')}
      <p id="hero-subtitle-error" class="field-error" role="alert">{errors.get('subtitle')}</p>
    {/if}
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-cta-text-input">{t('blocks.hero.ctaText')}</label>
    <input
      id="hero-cta-text-input"
      type="text"
      class="form-control"
      value={content.ctaText ?? ''}
      oninput={(e) => updateField('ctaText', e.currentTarget.value)}
      placeholder={t('blocks.hero.ctaTextPlaceholder')}
      aria-invalid={errors?.get('ctaText') ? 'true' : undefined}
      aria-describedby={errors?.get('ctaText') ? 'hero-cta-text-error' : undefined}
    />
    {#if errors?.get('ctaText')}
      <p id="hero-cta-text-error" class="field-error" role="alert">{errors.get('ctaText')}</p>
    {/if}
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-cta-url-input">{t('blocks.hero.ctaUrl')}</label>
    <input
      id="hero-cta-url-input"
      type="text"
      class="form-control"
      value={content.ctaUrl ?? ''}
      oninput={(e) => updateField('ctaUrl', e.currentTarget.value)}
      placeholder={t('blocks.hero.ctaUrlPlaceholder')}
      aria-invalid={errors?.get('ctaUrl') ? 'true' : undefined}
      aria-describedby={errors?.get('ctaUrl') ? 'hero-cta-url-error' : undefined}
    />
    {#if errors?.get('ctaUrl')}
      <p id="hero-cta-url-error" class="field-error" role="alert">{errors.get('ctaUrl')}</p>
    {/if}
  </div>
</div>

<style>
  .hero-editor {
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
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .form-control {
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-sm);
    box-sizing: border-box;
    font-family: inherit;
  }

  .form-control:focus {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
    border-color: var(--vz-editor-primary);
  }

  .form-textarea {
    padding: 0.375rem 0.5rem;
    resize: vertical;
  }

  .field-error {
    margin: 0;
    color: var(--vz-editor-error-text);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
  }

  .form-control[aria-invalid='true'] {
    border-color: var(--vz-editor-error);
    background: var(--vz-editor-error-surface);
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .form-group {
      gap: 0.375rem;
    }

    .form-label {
      font-size: var(--vz-editor-font-size-sm);
      color: var(--vz-editor-text-secondary);
    }

    .form-control {
      min-height: 44px;
      padding: 0 0.75rem;
      font-size: var(--vz-editor-font-size-md);
    }
  }
</style>

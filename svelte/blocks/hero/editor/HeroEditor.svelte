<script lang="ts">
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
  }

  let { content, onchange }: Props = $props();

  function updateField<K extends keyof HeroContent>(field: K, value: string): void {
    onchange({
      ...content,
      [field]: value
    });
  }
</script>

<div class="hero-editor">
  <div class="form-group">
    <label class="form-label" for="hero-title-input">Title</label>
    <input
      id="hero-title-input"
      type="text"
      class="form-control"
      value={content.title ?? ''}
      oninput={(e) => updateField('title', e.currentTarget.value)}
      placeholder="Enter headline..."
    />
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-subtitle-input">Subtitle</label>
    <textarea
      id="hero-subtitle-input"
      class="form-control form-textarea"
      value={content.subtitle ?? ''}
      oninput={(e) => updateField('subtitle', e.currentTarget.value)}
      placeholder="Enter supporting text..."
      rows="3"
    ></textarea>
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-cta-text-input">Button Text</label>
    <input
      id="hero-cta-text-input"
      type="text"
      class="form-control"
      value={content.ctaText ?? ''}
      oninput={(e) => updateField('ctaText', e.currentTarget.value)}
      placeholder="e.g. Get Started"
    />
  </div>

  <div class="form-group">
    <label class="form-label" for="hero-cta-url-input">Button URL</label>
    <input
      id="hero-cta-url-input"
      type="text"
      class="form-control"
      value={content.ctaUrl ?? ''}
      oninput={(e) => updateField('ctaUrl', e.currentTarget.value)}
      placeholder="https://... or #anchor"
    />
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
    gap: 0.375rem;
  }

  .form-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #334155;
  }

  .form-control {
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    font-size: 0.875rem;
    box-sizing: border-box;
    font-family: inherit;
  }

  .form-control:focus {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
    border-color: #2563eb;
  }

  .form-textarea {
    resize: vertical;
  }
</style>

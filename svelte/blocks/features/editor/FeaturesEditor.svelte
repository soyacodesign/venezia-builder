<script lang="ts">
  import RepeaterControl, { type RepeaterItem } from '../../../controls/RepeaterControl.svelte';
  import IconControl from '../../../controls/IconControl.svelte';
  import { t } from '../../../i18n';

  export interface FeatureItemContent extends RepeaterItem {
    id: string;
    title: string;
    description: string;
    icon: string;
  }

  export interface FeaturesContent {
    title?: string;
    subtitle?: string;
    items?: FeatureItemContent[];
    [key: string]: unknown;
  }

  interface Props {
    content: FeaturesContent;
    onchange: (updated: FeaturesContent) => void;
    errors?: ReadonlyMap<string, string>;
  }

  let { content, onchange, errors }: Props = $props();

  function updateField<K extends keyof FeaturesContent>(field: K, value: unknown): void {
    onchange({
      ...content,
      [field]: value,
    });
  }

  function handleItemsChange(items: RepeaterItem[]) {
    updateField('items', items as FeatureItemContent[]);
  }

  function createNewFeature(): FeatureItemContent {
    return {
      id: `feat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: 'New Feature',
      description: 'Feature description text...',
      icon: 'star',
    };
  }

  function updateItemField(index: number, key: keyof FeatureItemContent, value: string) {
    const current = [...(content.items ?? [])];
    const item = current[index];
    if (!item) return;
    current[index] = { ...item, [key]: value };
    handleItemsChange(current);
  }
</script>

<div class="features-editor">
  <div class="form-group">
    <label class="form-label" for="features-title-input">{t('blocks.features.title')}</label>
    <input
      id="features-title-input"
      type="text"
      class="form-control"
      value={content.title ?? ''}
      oninput={(e) => updateField('title', e.currentTarget.value)}
      placeholder={t('blocks.features.titlePlaceholder')}
      aria-invalid={errors?.get('title') ? 'true' : undefined}
      aria-describedby={errors?.get('title') ? 'features-title-error' : undefined}
    />
    {#if errors?.get('title')}
      <p id="features-title-error" class="field-error" role="alert">{errors.get('title')}</p>
    {/if}
  </div>

  <div class="form-group">
    <label class="form-label" for="features-subtitle-input">{t('blocks.features.subtitle')}</label>
    <textarea
      id="features-subtitle-input"
      class="form-control form-textarea"
      value={content.subtitle ?? ''}
      oninput={(e) => updateField('subtitle', e.currentTarget.value)}
      placeholder={t('blocks.features.subtitlePlaceholder')}
      rows="2"
      aria-invalid={errors?.get('subtitle') ? 'true' : undefined}
      aria-describedby={errors?.get('subtitle') ? 'features-subtitle-error' : undefined}></textarea>
    {#if errors?.get('subtitle')}
      <p id="features-subtitle-error" class="field-error" role="alert">{errors.get('subtitle')}</p>
    {/if}
  </div>

  <div class="form-group">
    <RepeaterControl
      label={t('blocks.features.items')}
      items={content.items ?? []}
      onchange={handleItemsChange}
      newItemFactory={createNewFeature}
    >
      {#snippet itemSnippet(item, index)}
        {@const feature = item as FeatureItemContent}
        <div class="feature-item-fields">
          <div class="form-group">
            <label class="form-label" for="feat-title-{feature.id}"
              >{t('blocks.features.itemTitle')}</label
            >
            <input
              id="feat-title-{feature.id}"
              type="text"
              class="form-control"
              value={feature.title}
              oninput={(e) => updateItemField(index, 'title', e.currentTarget.value)}
              aria-invalid={errors?.get(`items.${index}.title`) ? 'true' : undefined}
              aria-describedby={errors?.get(`items.${index}.title`)
                ? `feat-title-error-${feature.id}`
                : undefined}
            />
            {#if errors?.get(`items.${index}.title`)}
              <p id="feat-title-error-{feature.id}" class="field-error" role="alert">
                {errors.get(`items.${index}.title`)}
              </p>
            {/if}
          </div>
          <div class="form-group">
            <label class="form-label" for="feat-desc-{feature.id}"
              >{t('blocks.features.itemDescription')}</label
            >
            <textarea
              id="feat-desc-{feature.id}"
              class="form-control form-textarea"
              value={feature.description}
              oninput={(e) => updateItemField(index, 'description', e.currentTarget.value)}
              rows="2"
              aria-invalid={errors?.get(`items.${index}.description`) ? 'true' : undefined}
              aria-describedby={errors?.get(`items.${index}.description`)
                ? `feat-desc-error-${feature.id}`
                : undefined}></textarea>
            {#if errors?.get(`items.${index}.description`)}
              <p id="feat-desc-error-{feature.id}" class="field-error" role="alert">
                {errors.get(`items.${index}.description`)}
              </p>
            {/if}
          </div>
          <div class="form-group">
            <IconControl
              label={t('blocks.features.itemIcon')}
              value={feature.icon}
              onchange={(val) => updateItemField(index, 'icon', val)}
            />
          </div>
        </div>
      {/snippet}
    </RepeaterControl>
    {#if errors?.get('items')}
      <p class="field-error" role="alert">{errors.get('items')}</p>
    {/if}
  </div>
</div>

<style>
  .features-editor {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .form-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .form-control {
    min-height: 32px;
    padding: 0.25rem 0.5rem;
    font: inherit;
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: #1f2937;
    background-color: #ffffff;
    border: 1px solid #d1d5db;
    border-radius: 0.375rem;
    box-sizing: border-box;
  }

  .form-textarea {
    resize: vertical;
  }

  .feature-item-fields {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 100%;
  }

  .field-error {
    margin: 0;
    color: #b91c1c;
    font-size: 0.75rem;
    font-weight: 500;
  }

  .form-control[aria-invalid='true'] {
    border-color: #dc2626;
    background: #fef2f2;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .form-group {
      gap: 0.375rem;
    }

    .form-label {
      font-size: 0.8125rem;
      font-weight: 500;
      color: #374151;
    }

    .form-control {
      min-height: 44px;
      padding: 0.5rem 0.75rem;
      font-size: 0.875rem;
    }
  }
</style>

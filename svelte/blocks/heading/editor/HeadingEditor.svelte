<script lang="ts">
  import { t } from '../../../i18n';
  import { resolveHeadingLevel } from '../../headingLevel';

  export interface HeadingContent {
    text?: string;
    link?: string;
    headingLevel?: number;
    align?: 'left' | 'center' | 'right';
    [key: string]: unknown;
  }

  interface Props {
    content: HeadingContent;
    onchange: (patch: Record<string, unknown>) => void;
    errors?: ReadonlyMap<string, string>;
  }

  let { content, onchange, errors }: Props = $props();

  const uid = $props.id();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const align = $derived(content.align ?? 'left');

  function updateField(field: 'text' | 'link' | 'align', value: string): void {
    onchange({ [field]: value });
  }
</script>

<div class="heading-editor">
  <details class="heading-editor__section" open>
    <summary class="heading-editor__summary">{t('blocks.heading.section')}</summary>
    <div class="heading-editor__body">
      <div class="heading-editor__field">
        <label class="heading-editor__label" for={`${uid}-title`}>
          {t('blocks.heading.title')}
        </label>
        <textarea
          id={`${uid}-title`}
          class="heading-editor__control heading-editor__textarea"
          rows="3"
          value={content.text ?? ''}
          oninput={(event) => updateField('text', event.currentTarget.value)}
          aria-invalid={errors?.get('text') ? 'true' : undefined}
          aria-describedby={errors?.get('text') ? `${uid}-title-error` : undefined}></textarea>
        {#if errors?.get('text')}
          <p id={`${uid}-title-error`} class="heading-editor__error" role="alert">
            {errors.get('text')}
          </p>
        {/if}
      </div>

      <div class="heading-editor__field">
        <label class="heading-editor__label" for={`${uid}-link`}>
          {t('blocks.heading.link')}
        </label>
        <input
          id={`${uid}-link`}
          class="heading-editor__control"
          type="text"
          inputmode="url"
          value={content.link ?? ''}
          placeholder={t('blocks.heading.linkPlaceholder')}
          oninput={(event) => updateField('link', event.currentTarget.value)}
          aria-invalid={errors?.get('link') ? 'true' : undefined}
          aria-describedby={errors?.get('link') ? `${uid}-link-error` : undefined}
        />
        {#if errors?.get('link')}
          <p id={`${uid}-link-error`} class="heading-editor__error" role="alert">
            {errors.get('link')}
          </p>
        {/if}
      </div>

      <div class="heading-editor__row">
        <div class="heading-editor__field">
          <label class="heading-editor__label" for={`${uid}-tag`}>
            {t('blocks.heading.htmlTag')}
          </label>
          <select
            id={`${uid}-tag`}
            class="heading-editor__control"
            value={String(level)}
            onchange={(event) => onchange({ headingLevel: Number(event.currentTarget.value) })}
          >
            {#each [1, 2, 3, 4, 5, 6] as headingTag (headingTag)}
              <option value={String(headingTag)}>H{headingTag}</option>
            {/each}
          </select>
        </div>

        <div class="heading-editor__field">
          <label class="heading-editor__label" for={`${uid}-align`}>
            {t('blocks.heading.align')}
          </label>
          <select
            id={`${uid}-align`}
            class="heading-editor__control"
            value={align}
            onchange={(event) => updateField('align', event.currentTarget.value)}
          >
            <option value="left">{t('blocks.heading.alignLeft')}</option>
            <option value="center">{t('blocks.heading.alignCenter')}</option>
            <option value="right">{t('blocks.heading.alignRight')}</option>
          </select>
        </div>
      </div>

      <p class="heading-editor__notice" role="note">{t('blocks.heading.a11yNotice')}</p>
    </div>
  </details>
</div>

<style>
  .heading-editor {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .heading-editor__section {
    border: 1px solid #e2e8f0;
    border-radius: 0.5rem;
    background: #ffffff;
    overflow: hidden;
  }

  .heading-editor__summary {
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    color: #1e293b;
    font-size: 0.8125rem;
    font-weight: 700;
    cursor: pointer;
    list-style: none;
    user-select: none;
  }

  .heading-editor__summary::-webkit-details-marker {
    display: none;
  }

  .heading-editor__summary::after {
    content: '›';
    margin-left: auto;
    color: #64748b;
    font-size: 1rem;
    line-height: 1;
    transition: transform 0.15s ease;
  }

  .heading-editor__section[open] > .heading-editor__summary::after {
    transform: rotate(90deg);
  }

  .heading-editor__summary:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  .heading-editor__body {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 0.75rem;
    border-top: 1px solid #f1f5f9;
  }

  .heading-editor__field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
  }

  .heading-editor__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }

  .heading-editor__label {
    color: #475569;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .heading-editor__control {
    width: 100%;
    min-height: 36px;
    padding: 0.375rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    background: #ffffff;
    color: #0f172a;
    font: inherit;
    font-size: 0.8125rem;
    box-sizing: border-box;
  }

  .heading-editor__textarea {
    min-height: 76px;
    resize: vertical;
  }

  .heading-editor__control:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  .heading-editor__error {
    margin: 0;
    color: #b91c1c;
    font-size: 0.75rem;
  }

  .heading-editor__notice {
    margin: 0;
    padding: 0.5rem 0.625rem;
    border: 1px solid #bfdbfe;
    border-radius: 0.375rem;
    background: #eff6ff;
    color: #1e3a8a;
    font-size: 0.75rem;
    line-height: 1.4;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .heading-editor__label {
      font-size: 0.8125rem;
    }

    .heading-editor__control {
      min-height: 44px;
    }
  }
</style>

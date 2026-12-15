<script lang="ts">
  import type { PropertySchema } from '../../core/types/schema';
  import { t } from '../i18n';
  import { translatePropertyLabel } from '../i18n/schemaLabels';
  import { getMediaPicker } from '../media/mediaContext';
  import IconControl from '../controls/IconControl.svelte';

  interface Props {
    property: PropertySchema;
    value: unknown;
    onchange: (value: unknown) => void;
    error?: string | undefined;
  }

  const { property, value, onchange, error }: Props = $props();
  const uid = $props.id();
  const fieldId = `schema-${uid}`;
  const errorId = `${fieldId}-error`;
  const mediaPicker = getMediaPicker();
  const propertyLabel = $derived(translatePropertyLabel(property.label));

  function isRecord(input: unknown): input is Record<string, unknown> {
    return typeof input === 'object' && input !== null && !Array.isArray(input);
  }

  function toText(input: unknown): string {
    if (typeof input === 'string') return input;
    if (Array.isArray(input)) return input.map((item) => String(item)).join('\n');
    if (input === null || input === undefined) return '';
    return String(input);
  }

  function toNumber(input: unknown): number {
    const parsed = typeof input === 'number' ? input : Number(input);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function toImage(input: unknown): {
    src: string;
    alt: string;
    width: number;
    height: number;
  } {
    const record = isRecord(input) ? input : {};
    return {
      src: typeof record['src'] === 'string' ? record['src'] : '',
      alt: typeof record['alt'] === 'string' ? record['alt'] : '',
      width: typeof record['width'] === 'number' ? record['width'] : 1,
      height: typeof record['height'] === 'number' ? record['height'] : 1,
    };
  }

  function toPlainText(input: unknown): string {
    if (typeof input === 'string') return input;
    if (Array.isArray(input)) return input.map(toPlainText).join('\n');
    if (isRecord(input)) {
      if (typeof input['text'] === 'string') return input['text'];
      if (Array.isArray(input['children'])) {
        return input['children'].map(toPlainText).join('');
      }
    }
    return '';
  }

  const textValue = $derived(toText(value));
  const numberValue = $derived(toNumber(value));
  const booleanValue = $derived(value === true);
  const selectValue = $derived(typeof value === 'string' ? value : '');
  const imageValue = $derived(toImage(value));
  const richTextValue = $derived(toPlainText(value));

  function updateText(event: Event): void {
    onchange((event.currentTarget as HTMLInputElement | HTMLTextAreaElement).value);
  }

  function updateNumber(event: Event): void {
    onchange(Number((event.currentTarget as HTMLInputElement).value));
  }

  function updateBoolean(event: Event): void {
    onchange((event.currentTarget as HTMLInputElement).checked);
  }

  function updateImage(patch: Partial<ReturnType<typeof toImage>>): void {
    onchange({ ...imageValue, ...patch });
  }
</script>

{#if property.type === 'boolean'}
  <div class="schema-field">
    <label class="schema-check" for={fieldId}>
      <input
        id={fieldId}
        type="checkbox"
        checked={booleanValue}
        onchange={updateBoolean}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      <span>{propertyLabel}</span>
    </label>
    {#if error}
      <p id={errorId} class="schema-error" role="alert">{error}</p>
    {/if}
  </div>
{:else}
  <div class="schema-field">
    <label class="schema-label" for={fieldId}>{propertyLabel}</label>

    {#if property.type === 'textarea'}
      <textarea
        id={fieldId}
        class="schema-input schema-textarea"
        rows="3"
        value={textValue}
        oninput={updateText}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}></textarea>
    {:else if property.type === 'richtext'}
      <textarea
        id={fieldId}
        class="schema-input schema-textarea"
        rows="3"
        value={richTextValue}
        oninput={updateText}
        placeholder={t('schema.richtextPlaceholder')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}></textarea>
    {:else if property.type === 'number'}
      <input
        id={fieldId}
        class="schema-input"
        type="number"
        value={numberValue}
        oninput={updateNumber}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
      />
    {:else if property.type === 'url'}
      <input
        id={fieldId}
        class="schema-input"
        type="url"
        value={textValue}
        oninput={updateText}
        placeholder={t('schema.urlPlaceholder')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
      />
    {:else if property.type === 'icon'}
      <IconControl label={propertyLabel} value={textValue} onchange={(value) => onchange(value)} />
    {:else if property.type === 'image'}
      <div class="schema-image">
        <label class="schema-sublabel" for={`${fieldId}-src`}>
          {t('schema.imageUrl')}
          <input
            id={`${fieldId}-src`}
            class="schema-input"
            type="url"
            value={imageValue.src}
            oninput={(event) => updateImage({ src: event.currentTarget.value })}
            placeholder={t('schema.urlPlaceholder')}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </label>
        <label class="schema-sublabel" for={`${fieldId}-alt`}>
          {t('schema.imageAlt')}
          <input
            id={`${fieldId}-alt`}
            class="schema-input"
            type="text"
            value={imageValue.alt}
            oninput={(event) => updateImage({ alt: event.currentTarget.value })}
          />
        </label>
        <div class="schema-image-size">
          <label class="schema-sublabel" for={`${fieldId}-width`}>
            {t('schema.imageWidth')}
            <input
              id={`${fieldId}-width`}
              class="schema-input"
              type="number"
              min="1"
              value={imageValue.width}
              oninput={(event) => updateImage({ width: Number(event.currentTarget.value) })}
            />
          </label>
          <label class="schema-sublabel" for={`${fieldId}-height`}>
            {t('schema.imageHeight')}
            <input
              id={`${fieldId}-height`}
              class="schema-input"
              type="number"
              min="1"
              value={imageValue.height}
              oninput={(event) => updateImage({ height: Number(event.currentTarget.value) })}
            />
          </label>
        </div>
        {#if mediaPicker}
          <button
            type="button"
            class="schema-library"
            onclick={() =>
              mediaPicker.openPicker((asset) =>
                onchange({
                  src: asset.src,
                  alt: asset.alt,
                  width: asset.width,
                  height: asset.height,
                }),
              )}
          >
            {t('schema.chooseFromLibrary')}
          </button>
        {/if}
      </div>
    {:else if property.type === 'select'}
      <select
        id={fieldId}
        class="schema-input"
        value={selectValue}
        onchange={(event) => onchange(event.currentTarget.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        {#each property.options ?? [] as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    {:else}
      <input
        id={fieldId}
        class="schema-input"
        type="text"
        value={textValue}
        oninput={updateText}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
      />
    {/if}

    {#if error}
      <p id={errorId} class="schema-error" role="alert">{error}</p>
    {/if}
  </div>
{/if}

<style>
  .schema-field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .schema-label,
  .schema-sublabel {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .schema-sublabel {
    font-weight: 500;
  }

  .schema-input {
    min-height: 32px;
    padding: 0.25rem 0.5rem;
    border: 1px solid #d1d5db;
    border-radius: 0.25rem;
    box-sizing: border-box;
    font: inherit;
    font-size: 0.8125rem;
  }

  .schema-textarea {
    min-height: 72px;
    resize: vertical;
  }

  .schema-check {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 32px;
    font-size: 0.75rem;
    font-weight: 500;
    color: #374151;
  }

  .schema-check input {
    width: 18px;
    height: 18px;
  }

  .schema-image {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 0.5rem;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
  }

  .schema-image-size {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.375rem;
  }

  .schema-library {
    min-height: 32px;
    padding: 0.25rem 0.625rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #ffffff;
    color: #1d4ed8;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .schema-error {
    margin: 0.25rem 0 0;
    color: #b91c1c;
    font-size: 0.75rem;
    font-weight: 500;
  }

  .schema-input[aria-invalid='true'] {
    border-color: #dc2626;
    background: #fef2f2;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .schema-label,
    .schema-sublabel {
      font-size: 0.8125rem;
      font-weight: 500;
      color: #374151;
    }

    .schema-sublabel {
      font-size: 0.75rem;
      font-weight: 600;
      color: #475569;
    }

    .schema-input {
      min-height: 44px;
      padding: 0.375rem 0.5rem;
      font-size: 0.875rem;
    }

    .schema-textarea {
      min-height: 88px;
    }

    .schema-check {
      min-height: 44px;
      font-size: 0.8125rem;
    }

    .schema-check input {
      width: 20px;
      height: 20px;
    }

    .schema-image-size {
      gap: 0.5rem;
    }

    .schema-library {
      min-height: 44px;
      padding: 0.375rem 0.75rem;
    }
  }
</style>

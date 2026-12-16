<script lang="ts">
  import { t } from '../../../i18n';

  interface Props {
    content: Record<string, unknown>;
    onchange: (patch: Record<string, unknown>) => void;
  }

  let { content, onchange }: Props = $props();

  const uid = $props.id();

  function valueOr(key: string, fallback: string): string {
    const raw = content[key];
    return typeof raw === 'string' ? raw : fallback;
  }

  function updateLength(key: string, raw: string): void {
    const trimmed = raw.trim();
    onchange({ [key]: trimmed === '' ? undefined : trimmed });
  }
</script>

<fieldset class="container-editor">
  <legend class="container-editor__title">{t('properties.containerLayout')}</legend>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-direction`}>
      {t('properties.containerDirection')}
    </label>
    <select
      id={`${uid}-direction`}
      class="container-editor__control"
      value={valueOr('direction', 'column')}
      onchange={(event) => onchange({ direction: event.currentTarget.value })}
    >
      <option value="column">{t('containerOption.column')}</option>
      <option value="row">{t('containerOption.row')}</option>
      <option value="row-reverse">{t('containerOption.rowReverse')}</option>
      <option value="column-reverse">{t('containerOption.columnReverse')}</option>
    </select>
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-content-width`}>
      {t('properties.containerContentWidth')}
    </label>
    <select
      id={`${uid}-content-width`}
      class="container-editor__control"
      value={valueOr('contentWidth', 'boxed')}
      onchange={(event) => onchange({ contentWidth: event.currentTarget.value })}
    >
      <option value="boxed">{t('containerOption.boxed')}</option>
      <option value="full">{t('containerOption.full')}</option>
    </select>
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-width`}>
      {t('properties.containerWidth')}
    </label>
    <input
      id={`${uid}-width`}
      class="container-editor__control"
      type="text"
      value={valueOr('width', '100%')}
      placeholder="100%"
      oninput={(event) => updateLength('width', event.currentTarget.value)}
    />
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-min-height`}>
      {t('properties.containerMinHeight')}
    </label>
    <input
      id={`${uid}-min-height`}
      class="container-editor__control"
      type="text"
      value={valueOr('minHeight', '')}
      placeholder="0px"
      oninput={(event) => updateLength('minHeight', event.currentTarget.value)}
    />
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-justify`}>
      {t('properties.containerJustify')}
    </label>
    <select
      id={`${uid}-justify`}
      class="container-editor__control"
      value={valueOr('justifyContent', 'flex-start')}
      onchange={(event) => onchange({ justifyContent: event.currentTarget.value })}
    >
      <option value="flex-start">{t('containerOption.start')}</option>
      <option value="center">{t('containerOption.center')}</option>
      <option value="flex-end">{t('containerOption.end')}</option>
      <option value="space-between">{t('containerOption.spaceBetween')}</option>
      <option value="space-around">{t('containerOption.spaceAround')}</option>
      <option value="space-evenly">{t('containerOption.spaceEvenly')}</option>
    </select>
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-align-items`}>
      {t('properties.containerAlignItems')}
    </label>
    <select
      id={`${uid}-align-items`}
      class="container-editor__control"
      value={valueOr('alignItems', 'stretch')}
      onchange={(event) => onchange({ alignItems: event.currentTarget.value })}
    >
      <option value="flex-start">{t('containerOption.start')}</option>
      <option value="center">{t('containerOption.center')}</option>
      <option value="flex-end">{t('containerOption.end')}</option>
      <option value="stretch">{t('containerOption.stretch')}</option>
    </select>
  </div>

  <div class="container-editor__gaps">
    <div class="container-editor__field">
      <label class="container-editor__label" for={`${uid}-gap-row`}>
        {t('properties.containerGapRow')}
      </label>
      <input
        id={`${uid}-gap-row`}
        class="container-editor__control"
        type="text"
        value={valueOr('gapRow', '')}
        placeholder="2rem"
        oninput={(event) => updateLength('gapRow', event.currentTarget.value)}
      />
    </div>
    <div class="container-editor__field">
      <label class="container-editor__label" for={`${uid}-gap-column`}>
        {t('properties.containerGapColumn')}
      </label>
      <input
        id={`${uid}-gap-column`}
        class="container-editor__control"
        type="text"
        value={valueOr('gapColumn', '')}
        placeholder="2rem"
        oninput={(event) => updateLength('gapColumn', event.currentTarget.value)}
      />
    </div>
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-wrap`}>
      {t('properties.containerWrap')}
    </label>
    <select
      id={`${uid}-wrap`}
      class="container-editor__control"
      value={valueOr('wrap', 'nowrap')}
      onchange={(event) => onchange({ wrap: event.currentTarget.value })}
    >
      <option value="nowrap">{t('containerOption.nowrap')}</option>
      <option value="wrap">{t('containerOption.wrap')}</option>
    </select>
  </div>

  <div class="container-editor__field">
    <label class="container-editor__label" for={`${uid}-align-content`}>
      {t('properties.containerAlignContent')}
    </label>
    <select
      id={`${uid}-align-content`}
      class="container-editor__control"
      value={valueOr('alignContent', 'flex-start')}
      onchange={(event) => onchange({ alignContent: event.currentTarget.value })}
    >
      <option value="flex-start">{t('containerOption.start')}</option>
      <option value="center">{t('containerOption.center')}</option>
      <option value="flex-end">{t('containerOption.end')}</option>
      <option value="space-between">{t('containerOption.spaceBetween')}</option>
      <option value="space-around">{t('containerOption.spaceAround')}</option>
      <option value="space-evenly">{t('containerOption.spaceEvenly')}</option>
      <option value="stretch">{t('containerOption.stretch')}</option>
    </select>
  </div>
</fieldset>

<style>
  .container-editor {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    border: none;
    min-width: 0;
  }

  .container-editor__title {
    padding: 0;
    font-size: 0.75rem;
    font-weight: 700;
    color: #475569;
  }

  .container-editor__field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
  }

  .container-editor__gaps {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .container-editor__label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .container-editor__control {
    width: 100%;
    min-height: 36px;
    padding: 0.375rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    background: #fff;
    color: #0f172a;
    font: inherit;
    font-size: 0.8125rem;
    box-sizing: border-box;
  }

  .container-editor__control:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .container-editor__label {
      font-size: 0.8125rem;
    }

    .container-editor__control {
      min-height: 44px;
    }
  }
</style>

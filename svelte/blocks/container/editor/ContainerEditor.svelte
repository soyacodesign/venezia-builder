<script lang="ts">
  import {
    AlignCenterVertical,
    AlignEndVertical,
    AlignHorizontalDistributeCenter,
    AlignHorizontalJustifyCenter,
    AlignHorizontalJustifyEnd,
    AlignHorizontalJustifyStart,
    AlignHorizontalSpaceAround,
    AlignHorizontalSpaceBetween,
    AlignStartVertical,
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    StretchVertical,
  } from '@lucide/svelte';
  import { t } from '../../../i18n';
  import {
    resolveContainerLayout,
    type ContainerDevice,
  } from '../../../../core/blocks/container/layout';

  interface Props {
    content: Record<string, unknown>;
    onchange: (patch: Record<string, unknown>) => void;
    device?: ContainerDevice;
  }

  let { content, onchange, device = 'desktop' }: Props = $props();

  const uid = $props.id();
  const UNITS = ['px', '%', 'rem', 'em', 'vw', 'vh'] as const;
  type LengthUnit = (typeof UNITS)[number];
  const LENGTH_PATTERN = /^(-?(?:\d+(?:\.\d+)?|\.\d+))(px|%|rem|em|vw|vh)$/;

  const DIRECTION_OPTIONS = [
    { value: 'column', labelKey: 'containerOption.column', icon: ArrowDown },
    { value: 'row', labelKey: 'containerOption.row', icon: ArrowRight },
    { value: 'row-reverse', labelKey: 'containerOption.rowReverse', icon: ArrowLeft },
    { value: 'column-reverse', labelKey: 'containerOption.columnReverse', icon: ArrowUp },
  ] as const;

  const JUSTIFY_OPTIONS = [
    {
      value: 'flex-start',
      labelKey: 'containerOption.start',
      icon: AlignHorizontalJustifyStart,
    },
    { value: 'center', labelKey: 'containerOption.center', icon: AlignHorizontalJustifyCenter },
    { value: 'flex-end', labelKey: 'containerOption.end', icon: AlignHorizontalJustifyEnd },
    {
      value: 'space-between',
      labelKey: 'containerOption.spaceBetween',
      icon: AlignHorizontalSpaceBetween,
    },
    {
      value: 'space-around',
      labelKey: 'containerOption.spaceAround',
      icon: AlignHorizontalSpaceAround,
    },
    {
      value: 'space-evenly',
      labelKey: 'containerOption.spaceEvenly',
      icon: AlignHorizontalDistributeCenter,
    },
  ] as const;

  const ALIGN_OPTIONS = [
    { value: 'flex-start', labelKey: 'containerOption.start', icon: AlignStartVertical },
    { value: 'center', labelKey: 'containerOption.center', icon: AlignCenterVertical },
    { value: 'flex-end', labelKey: 'containerOption.end', icon: AlignEndVertical },
    { value: 'stretch', labelKey: 'containerOption.stretch', icon: StretchVertical },
  ] as const;

  const ALIGN_CONTENT_OPTIONS = [
    { value: 'flex-start', labelKey: 'containerOption.start', icon: AlignHorizontalJustifyStart },
    { value: 'center', labelKey: 'containerOption.center', icon: AlignHorizontalJustifyCenter },
    { value: 'flex-end', labelKey: 'containerOption.end', icon: AlignHorizontalJustifyEnd },
    {
      value: 'space-between',
      labelKey: 'containerOption.spaceBetween',
      icon: AlignHorizontalSpaceBetween,
    },
    {
      value: 'space-around',
      labelKey: 'containerOption.spaceAround',
      icon: AlignHorizontalSpaceAround,
    },
    {
      value: 'space-evenly',
      labelKey: 'containerOption.spaceEvenly',
      icon: AlignHorizontalDistributeCenter,
    },
    { value: 'stretch', labelKey: 'containerOption.stretch', icon: StretchVertical },
  ] as const;

  let gapsLinked = $state(false);
  const layout = $derived(resolveContainerLayout(content, device));

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function emitPatch(patch: Record<string, unknown>): void {
    if (device === 'desktop') {
      onchange(patch);
      return;
    }
    const rawResponsive = content['responsive'];
    const responsive: Record<string, unknown> = isRecord(rawResponsive) ? { ...rawResponsive } : {};
    const rawDevice = responsive[device];
    const deviceOverrides: Record<string, unknown> = isRecord(rawDevice) ? { ...rawDevice } : {};
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) delete deviceOverrides[key];
      else deviceOverrides[key] = value;
    }
    if (Object.keys(deviceOverrides).length > 0) responsive[device] = deviceOverrides;
    else delete responsive[device];
    onchange({ responsive });
  }

  function parseLength(raw: string, fallbackNumber: string): { number: string; unit: LengthUnit } {
    const match = LENGTH_PATTERN.exec(raw.trim());
    if (!match) {
      if (raw.trim() === '0') return { number: '0', unit: 'px' };
      return { number: fallbackNumber, unit: 'px' };
    }
    return { number: match[1] ?? fallbackNumber, unit: (match[2] as LengthUnit) ?? 'px' };
  }

  const widthLength = $derived(parseLength(layout.width, '100'));
  const minHeightRaw = $derived(layout.minHeight ?? '');
  const minHeightLength = $derived(
    minHeightRaw === '' ? { number: '', unit: 'px' as LengthUnit } : parseLength(minHeightRaw, '0'),
  );

  function updateLength(key: string, numberValue: string, unit: LengthUnit): void {
    const trimmed = numberValue.trim();
    if (trimmed === '') {
      emitPatch({ [key]: undefined });
      return;
    }
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric)) return;
    emitPatch({ [key]: `${trimmed}${unit}` });
  }

  function updateUnit(key: string, currentNumber: string, unit: LengthUnit, optional = true): void {
    const numberValue = currentNumber.trim();
    if (numberValue === '') {
      if (optional) return;
      updateLength(key, '100', unit);
      return;
    }
    updateLength(key, numberValue, unit);
  }

  function updateGap(key: 'gapRow' | 'gapColumn', raw: string): void {
    const trimmed = raw.trim();
    const value = trimmed === '' ? undefined : trimmed;
    if (gapsLinked) {
      emitPatch({ gapRow: value, gapColumn: value });
      return;
    }
    emitPatch({ [key]: value });
  }

  function setValue(key: string, value: string): void {
    emitPatch({ [key]: value });
  }
</script>

<div class="container-editor">
  {#if device !== 'desktop'}
    <p class="container-editor__device-hint">
      {t('properties.containerResponsiveHint', { device: t(`editor.device.${device}`) })}
    </p>
  {/if}

  <details class="container-editor__section" open>
    <summary class="container-editor__summary">{t('properties.containerSection')}</summary>
    <div class="container-editor__body">
      <div class="container-editor__field">
        <span class="container-editor__label">{t('properties.containerLayoutType')}</span>
        <span class="container-editor__flexbox">{t('containerOption.flexbox')}</span>
      </div>

      <div class="container-editor__field">
        <label class="container-editor__label" for={`${uid}-content-width`}>
          {t('properties.containerContentWidth')}
        </label>
        <select
          id={`${uid}-content-width`}
          class="container-editor__control"
          value={layout.contentWidth}
          onchange={(event) => setValue('contentWidth', event.currentTarget.value)}
        >
          <option value="boxed">{t('containerOption.boxed')}</option>
          <option value="full">{t('containerOption.full')}</option>
        </select>
      </div>

      <div class="container-editor__field">
        <label class="container-editor__label" for={`${uid}-width-number`}>
          {t('properties.containerWidth')}
        </label>
        <div class="container-editor__length">
          <input
            id={`${uid}-width-number`}
            class="container-editor__control"
            type="number"
            step="any"
            value={widthLength.number}
            aria-label={t('properties.containerWidth')}
            oninput={(event) => updateLength('width', event.currentTarget.value, widthLength.unit)}
          />
          <select
            class="container-editor__control container-editor__unit"
            value={widthLength.unit}
            aria-label={`${t('properties.containerWidth')} ${t('properties.containerUnit')}`}
            onchange={(event) =>
              updateUnit(
                'width',
                widthLength.number,
                event.currentTarget.value as LengthUnit,
                false,
              )}
          >
            {#each UNITS as unit (unit)}
              <option value={unit}>{unit}</option>
            {/each}
          </select>
        </div>
      </div>

      <div class="container-editor__field">
        <label class="container-editor__label" for={`${uid}-min-height-number`}>
          {t('properties.containerMinHeight')}
        </label>
        <div class="container-editor__length">
          <input
            id={`${uid}-min-height-number`}
            class="container-editor__control"
            type="number"
            step="any"
            value={minHeightLength.number}
            placeholder="0"
            aria-label={t('properties.containerMinHeight')}
            oninput={(event) =>
              updateLength('minHeight', event.currentTarget.value, minHeightLength.unit)}
          />
          <select
            class="container-editor__control container-editor__unit"
            value={minHeightLength.unit}
            aria-label={`${t('properties.containerMinHeight')} ${t('properties.containerUnit')}`}
            onchange={(event) =>
              updateUnit(
                'minHeight',
                minHeightLength.number,
                event.currentTarget.value as LengthUnit,
              )}
          >
            {#each UNITS as unit (unit)}
              <option value={unit}>{unit}</option>
            {/each}
          </select>
        </div>
      </div>
    </div>
  </details>

  <details class="container-editor__section" open>
    <summary class="container-editor__summary">{t('properties.containerElements')}</summary>
    <div class="container-editor__body">
      <div
        class="container-editor__field"
        role="group"
        aria-label={t('properties.containerDirection')}
      >
        <span class="container-editor__label">{t('properties.containerDirection')}</span>
        <div class="container-editor__segmented">
          {#each DIRECTION_OPTIONS as option (option.value)}
            {@const Icon = option.icon}
            <button
              type="button"
              class="container-editor__icon-btn"
              class:is-active={layout.direction === option.value}
              aria-pressed={layout.direction === option.value}
              aria-label={t(option.labelKey)}
              title={t(option.labelKey)}
              onclick={() => setValue('direction', option.value)}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          {/each}
        </div>
      </div>

      <div
        class="container-editor__field"
        role="group"
        aria-label={t('properties.containerJustify')}
      >
        <span class="container-editor__label">{t('properties.containerJustify')}</span>
        <div class="container-editor__segmented container-editor__segmented--wide">
          {#each JUSTIFY_OPTIONS as option (option.value)}
            {@const Icon = option.icon}
            <button
              type="button"
              class="container-editor__icon-btn"
              class:is-active={(layout.justifyContent ?? 'flex-start') === option.value}
              aria-pressed={(layout.justifyContent ?? 'flex-start') === option.value}
              aria-label={t(option.labelKey)}
              title={t(option.labelKey)}
              onclick={() => setValue('justifyContent', option.value)}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          {/each}
        </div>
      </div>

      <div
        class="container-editor__field"
        role="group"
        aria-label={t('properties.containerAlignItems')}
      >
        <span class="container-editor__label">{t('properties.containerAlignItems')}</span>
        <div class="container-editor__segmented">
          {#each ALIGN_OPTIONS as option (option.value)}
            {@const Icon = option.icon}
            <button
              type="button"
              class="container-editor__icon-btn"
              class:is-active={(layout.alignItems ?? 'stretch') === option.value}
              aria-pressed={(layout.alignItems ?? 'stretch') === option.value}
              aria-label={t(option.labelKey)}
              title={t(option.labelKey)}
              onclick={() => setValue('alignItems', option.value)}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          {/each}
        </div>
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
            value={layout.gapRow ?? ''}
            placeholder="0px"
            oninput={(event) => updateGap('gapRow', event.currentTarget.value)}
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
            value={layout.gapColumn ?? ''}
            placeholder="0px"
            oninput={(event) => updateGap('gapColumn', event.currentTarget.value)}
          />
        </div>
        <button
          type="button"
          class="container-editor__link-btn"
          class:is-active={gapsLinked}
          aria-pressed={gapsLinked}
          aria-label={gapsLinked ? t('spacing.unlink') : t('spacing.link')}
          title={gapsLinked ? t('spacing.unlink') : t('spacing.link')}
          onclick={() => (gapsLinked = !gapsLinked)}
        >
          {gapsLinked ? '∞' : '↔'}
        </button>
      </div>

      <div class="container-editor__field" role="group" aria-label={t('properties.containerWrap')}>
        <span class="container-editor__label">{t('properties.containerWrap')}</span>
        <div class="container-editor__segmented container-editor__segmented--text">
          <button
            type="button"
            class="container-editor__text-btn"
            class:is-active={(layout.wrap ?? 'nowrap') === 'nowrap'}
            aria-pressed={(layout.wrap ?? 'nowrap') === 'nowrap'}
            onclick={() => setValue('wrap', 'nowrap')}
          >
            {t('containerOption.nowrap')}
          </button>
          <button
            type="button"
            class="container-editor__text-btn"
            class:is-active={(layout.wrap ?? 'nowrap') === 'wrap'}
            aria-pressed={(layout.wrap ?? 'nowrap') === 'wrap'}
            onclick={() => setValue('wrap', 'wrap')}
          >
            {t('containerOption.wrap')}
          </button>
        </div>
      </div>
    </div>
  </details>

  <details class="container-editor__section">
    <summary class="container-editor__summary">{t('properties.containerAdvanced')}</summary>
    <div class="container-editor__body">
      <div
        class="container-editor__field"
        role="group"
        aria-label={t('properties.containerAlignContent')}
      >
        <span class="container-editor__label">{t('properties.containerAlignContent')}</span>
        <div class="container-editor__segmented container-editor__segmented--wide">
          {#each ALIGN_CONTENT_OPTIONS as option (option.value)}
            {@const Icon = option.icon}
            <button
              type="button"
              class="container-editor__icon-btn"
              class:is-active={(layout.alignContent ?? 'flex-start') === option.value}
              aria-pressed={(layout.alignContent ?? 'flex-start') === option.value}
              aria-label={t(option.labelKey)}
              title={t(option.labelKey)}
              onclick={() => setValue('alignContent', option.value)}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          {/each}
        </div>
      </div>
    </div>
  </details>
</div>

<style>
  .container-editor {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .container-editor__device-hint {
    margin: 0;
    padding: 0.5rem 0.625rem;
    border: 1px solid #bfdbfe;
    border-radius: 0.375rem;
    background: #eff6ff;
    color: #1e3a8a;
    font-size: 0.75rem;
    line-height: 1.4;
  }

  .container-editor__section {
    border: 1px solid #e2e8f0;
    border-radius: 0.5rem;
    background: #ffffff;
    overflow: hidden;
  }

  .container-editor__summary {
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

  .container-editor__summary::-webkit-details-marker {
    display: none;
  }

  .container-editor__summary::after {
    content: '›';
    margin-left: auto;
    color: #64748b;
    font-size: 1rem;
    line-height: 1;
    transition: transform 0.15s ease;
  }

  .container-editor__section[open] > .container-editor__summary::after {
    transform: rotate(90deg);
  }

  .container-editor__summary:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: -3px;
  }

  .container-editor__body {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 0.75rem;
    border-top: 1px solid #f1f5f9;
  }

  .container-editor__field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
  }

  .container-editor__label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .container-editor__flexbox {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0.375rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    background: #f8fafc;
    color: #0f172a;
    font-size: 0.8125rem;
  }

  .container-editor__length {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 76px;
    gap: 0.375rem;
  }

  .container-editor__unit {
    text-transform: lowercase;
  }

  .container-editor__segmented {
    display: flex;
    gap: 2px;
    padding: 2px;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    background: #f8fafc;
  }

  .container-editor__segmented--wide {
    flex-wrap: wrap;
  }

  .container-editor__icon-btn {
    display: inline-flex;
    flex: 1 0 32px;
    align-items: center;
    justify-content: center;
    min-width: 32px;
    min-height: 36px;
    padding: 0;
    border: none;
    border-radius: 0.25rem;
    background: transparent;
    color: #475569;
    cursor: pointer;
  }

  .container-editor__icon-btn:hover {
    background: #e2e8f0;
    color: #0f172a;
  }

  .container-editor__icon-btn.is-active,
  .container-editor__text-btn.is-active,
  .container-editor__link-btn.is-active {
    background: #2563eb;
    color: #ffffff;
  }

  .container-editor__segmented--text {
    gap: 0.25rem;
  }

  .container-editor__text-btn {
    flex: 1;
    min-height: 36px;
    padding: 0.25rem 0.5rem;
    border: none;
    border-radius: 0.25rem;
    background: transparent;
    color: #475569;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }

  .container-editor__text-btn:hover {
    background: #e2e8f0;
    color: #0f172a;
  }

  .container-editor__gaps {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 36px;
    gap: 0.5rem;
    align-items: end;
  }

  .container-editor__link-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    min-height: 36px;
    padding: 0;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    background: #f8fafc;
    color: #475569;
    font-size: 1rem;
    cursor: pointer;
  }

  .container-editor__link-btn:hover {
    background: #e2e8f0;
    color: #0f172a;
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

  .container-editor__control:focus-visible,
  .container-editor__icon-btn:focus-visible,
  .container-editor__text-btn:focus-visible,
  .container-editor__link-btn:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 2px;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .container-editor__label {
      font-size: 0.8125rem;
    }

    .container-editor__control,
    .container-editor__icon-btn,
    .container-editor__text-btn,
    .container-editor__link-btn {
      min-height: 44px;
    }

    .container-editor__icon-btn {
      flex-basis: 44px;
      min-width: 44px;
    }
  }
</style>

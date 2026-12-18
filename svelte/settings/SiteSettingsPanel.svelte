<script lang="ts">
  import type { GlobalSettings } from '../../core/types/global';
  import type {
    CssColor,
    CssFontFamily,
    FontWeight,
    TokenOrValue,
    TypographyValue,
  } from '../../core/types/styles';
  import { t } from '../i18n';
  import ColorControl from '../controls/ColorControl.svelte';
  import TypographyControl from '../controls/TypographyControl.svelte';

  interface Props {
    settings: GlobalSettings;
    onchange: (updated: GlobalSettings) => void;
    open?: boolean;
    onsave?: (() => void | Promise<void>) | undefined;
  }

  let { settings, onchange, open = true, onsave }: Props = $props();

  type TypographyRole = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'button';
  const TYPOGRAPHY_ROLES: TypographyRole[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body'];
  let typographyRole = $state<TypographyRole>('h2');
  const typographyValue = $derived(
    settings.typographyPresets[typographyRole] ?? settings.typographyPresets.body,
  );
  const buttonTypographyValue = $derived(
    settings.typographyPresets.button ?? settings.typographyPresets.body,
  );
  const buttonColorValue = $derived<TokenOrValue<CssColor>>(
    settings.buttons?.color ?? { source: 'custom', value: '#ffffff' },
  );
  const buttonBackgroundValue = $derived<TokenOrValue<CssColor>>(
    settings.buttons?.backgroundColor ?? {
      source: 'global',
      tokenId:
        settings.colors.find((color) => color.id === 'primary')?.id ??
        settings.colors[0]?.id ??
        'primary',
    },
  );

  function updateTypography(value: TypographyValue): void {
    onchange({
      ...settings,
      typographyPresets: {
        ...settings.typographyPresets,
        [typographyRole]: value,
      },
    });
  }

  function updateButtonTypography(value: TypographyValue): void {
    onchange({
      ...settings,
      typographyPresets: {
        ...settings.typographyPresets,
        button: value,
      },
    });
  }

  function updateButtonColor(value: TokenOrValue<CssColor>): void {
    onchange({
      ...settings,
      buttons: { ...(settings.buttons ?? {}), color: value },
    });
  }

  function updateButtonBackground(value: TokenOrValue<CssColor>): void {
    onchange({
      ...settings,
      buttons: { ...(settings.buttons ?? {}), backgroundColor: value },
    });
  }

  function updateButtonLength(key: 'borderRadius' | 'paddingY' | 'paddingX', value: string): void {
    const next = { ...(settings.buttons ?? {}) };
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      delete next[key];
    } else {
      next[key] = trimmed;
    }
    const nextSettings: GlobalSettings = { ...settings };
    if (Object.keys(next).length > 0) {
      nextSettings.buttons = next;
    } else {
      delete nextSettings.buttons;
    }
    onchange(nextSettings);
  }

  function resetButtons(): void {
    const nextSettings: GlobalSettings = { ...settings };
    delete nextSettings.buttons;
    onchange(nextSettings);
  }

  function updateColor(index: number, key: 'name' | 'value', val: string): void {
    const nextColors = [...settings.colors];
    const current = nextColors[index];
    if (!current) return;
    nextColors[index] = {
      ...current,
      [key]: val as CssColor,
    };
    onchange({ ...settings, colors: nextColors });
  }

  function addColor(): void {
    const id = `c_${Date.now()}`;
    const nextColors = [
      ...settings.colors,
      { id, name: 'New Color', value: '#000000' as CssColor },
    ];
    onchange({ ...settings, colors: nextColors });
  }

  function removeColor(index: number): void {
    const nextColors = settings.colors.filter((_, i) => i !== index);
    onchange({ ...settings, colors: nextColors });
  }

  function updateFont(index: number, key: 'name' | 'family' | 'fallback', val: string): void {
    const nextFonts = [...settings.fonts];
    const current = nextFonts[index];
    if (!current) return;
    nextFonts[index] = {
      ...current,
      [key]: val as CssFontFamily,
    };
    onchange({ ...settings, fonts: nextFonts });
  }

  function addFont(): void {
    const id = `f_${Date.now()}`;
    const nextFonts = [
      ...settings.fonts,
      {
        id,
        name: 'New Font',
        family: 'sans-serif' as CssFontFamily,
        fallback: 'sans-serif' as CssFontFamily,
        weights: [400] as FontWeight[],
      },
    ];
    onchange({ ...settings, fonts: nextFonts });
  }

  function removeFont(index: number): void {
    const nextFonts = settings.fonts.filter((_, i) => i !== index);
    onchange({ ...settings, fonts: nextFonts });
  }

  function updateLayoutWidth(val: number): void {
    onchange({
      ...settings,
      layout: {
        ...settings.layout,
        containerWidth: val,
      },
    });
  }

  function updateBorderRadius(val: string): void {
    onchange({
      ...settings,
      borderRadius: val,
    });
  }

  function backgroundColor(): TokenOrValue<CssColor> {
    if (settings.background?.color) return settings.background.color;
    const tokenId =
      settings.colors.find((color) => color.id === 'background')?.id ??
      settings.colors[0]?.id ??
      'background';
    return { source: 'global', tokenId };
  }

  function currentGradient(): NonNullable<NonNullable<GlobalSettings['background']>['gradient']> {
    if (settings.background?.gradient) return settings.background.gradient;
    const primary =
      settings.colors.find((color) => color.id === 'primary')?.id ??
      settings.colors[0]?.id ??
      'primary';
    const secondary =
      settings.colors.find((color) => color.id === 'secondary')?.id ??
      settings.colors[1]?.id ??
      primary;
    return {
      from: { source: 'global', tokenId: primary },
      to: { source: 'global', tokenId: secondary },
      angle: 180,
    };
  }

  function updateBackgroundColor(value: TokenOrValue<CssColor>): void {
    onchange({
      ...settings,
      background: { ...(settings.background ?? {}), color: value },
    });
  }

  function updateGradient(patch: {
    from?: TokenOrValue<CssColor>;
    to?: TokenOrValue<CssColor>;
    angle?: number;
  }): void {
    onchange({
      ...settings,
      background: {
        ...(settings.background ?? {}),
        gradient: { ...currentGradient(), ...patch },
      },
    });
  }

  function clearGradient(): void {
    const background = { ...(settings.background ?? {}) };
    delete background.gradient;
    onchange({ ...settings, background });
  }

  function updateSectionGap(val: string): void {
    onchange({
      ...settings,
      layout: { ...settings.layout, sectionGap: val },
    });
  }

  function updateBreakpoint(key: 'tablet' | 'mobile', val: number): void {
    onchange({
      ...settings,
      layout: {
        ...settings.layout,
        breakpoints: { ...settings.layout.breakpoints, [key]: val },
      },
    });
  }
</script>

<aside class="settings-panel" aria-label={t('settings.title')} hidden={!open}>
  <header class="settings-panel__header">
    <h2>{t('settings.title')}</h2>
  </header>

  <div class="settings-group">
    <h3 class="settings-group__title">{t('settings.group.system')}</h3>

    <!-- Colors Section -->
    <details class="settings-item" open>
      <summary class="settings-item__summary">{t('settings.colors')}</summary>
      <div class="settings-item__body">
        <ul class="color-list">
          {#each settings.colors as color, index (color.id)}
            <li class="color-row">
              <label class="field-label" for={`color-val-${color.id}`}>
                <span class="sr-only">{t('settings.colors.value')}: {color.name}</span>
                <input
                  id={`color-val-${color.id}`}
                  type="color"
                  value={color.value}
                  oninput={(e) => updateColor(index, 'value', e.currentTarget.value)}
                  class="touch-target color-picker"
                />
              </label>
              <label class="field-label" for={`color-name-${color.id}`}>
                <span class="sr-only">{t('settings.colors.name')}</span>
                <input
                  id={`color-name-${color.id}`}
                  type="text"
                  value={color.name}
                  oninput={(e) => updateColor(index, 'name', e.currentTarget.value)}
                  class="touch-target text-input"
                />
              </label>
              <button
                type="button"
                class="touch-target btn-danger"
                onclick={() => removeColor(index)}
                aria-label={`${t('settings.colors.remove')} ${color.name}`}
              >
                ×
              </button>
            </li>
          {/each}
        </ul>
        <button type="button" class="touch-target btn-primary" onclick={addColor}>
          {t('settings.colors.add')}
        </button>
      </div>
    </details>

    <!-- Fonts Section -->
    <details class="settings-item">
      <summary class="settings-item__summary">{t('settings.fonts')}</summary>
      <div class="settings-item__body">
        <ul class="font-list">
          {#each settings.fonts as font, index (font.id)}
            <li class="font-row">
              <label class="field-label" for={`font-name-${font.id}`}>
                <span class="label-text">{t('settings.fonts.name')}</span>
                <input
                  id={`font-name-${font.id}`}
                  type="text"
                  value={font.name}
                  oninput={(e) => updateFont(index, 'name', e.currentTarget.value)}
                  class="touch-target text-input"
                />
              </label>
              <label class="field-label" for={`font-family-${font.id}`}>
                <span class="label-text">{t('settings.fonts.family')}</span>
                <input
                  id={`font-family-${font.id}`}
                  type="text"
                  value={font.family}
                  oninput={(e) => updateFont(index, 'family', e.currentTarget.value)}
                  class="touch-target text-input"
                />
              </label>
              <label class="field-label" for={`font-fallback-${font.id}`}>
                <span class="label-text">{t('settings.fonts.fallback')}</span>
                <input
                  id={`font-fallback-${font.id}`}
                  type="text"
                  value={font.fallback}
                  oninput={(e) => updateFont(index, 'fallback', e.currentTarget.value)}
                  class="touch-target text-input"
                />
              </label>
              <button
                type="button"
                class="touch-target btn-danger"
                onclick={() => removeFont(index)}
                aria-label={`${t('settings.fonts.remove')} ${font.name}`}
              >
                ×
              </button>
            </li>
          {/each}
        </ul>
        <button type="button" class="touch-target btn-primary" onclick={addFont}>
          {t('settings.fonts.add')}
        </button>
      </div>
    </details>
  </div>

  <div class="settings-group">
    <h3 class="settings-group__title">{t('settings.group.theme')}</h3>

    <!-- Typography -->
    <details class="settings-item" open>
      <summary class="settings-item__summary">{t('settings.typography')}</summary>
      <div class="settings-item__body">
        <label class="field-label" for="typography-role">
          <span class="label-text">{t('settings.typography.role')}</span>
          <select
            id="typography-role"
            class="touch-target text-input"
            value={typographyRole}
            onchange={(e) => (typographyRole = e.currentTarget.value as TypographyRole)}
          >
            {#each TYPOGRAPHY_ROLES as role (role)}
              <option value={role}>{t(`settings.typography.role.${role}`)}</option>
            {/each}
          </select>
        </label>
        <TypographyControl
          label={t(`settings.typography.role.${typographyRole}`)}
          value={typographyValue}
          {settings}
          onchange={updateTypography}
        />
      </div>
    </details>

    <details class="settings-item">
      <summary class="settings-item__summary">{t('settings.buttons')}</summary>
      <div class="settings-item__body">
        <TypographyControl
          label={t('settings.buttons')}
          value={buttonTypographyValue}
          {settings}
          onchange={updateButtonTypography}
        />
        <ColorControl
          label={t('settings.buttons.color')}
          value={buttonColorValue}
          {settings}
          onchange={updateButtonColor}
        />
        <ColorControl
          label={t('settings.buttons.backgroundColor')}
          value={buttonBackgroundValue}
          {settings}
          onchange={updateButtonBackground}
        />
        <div class="buttons-lengths">
          <label class="field-label" for="button-border-radius">
            <span class="label-text">{t('settings.buttons.borderRadius')}</span>
            <input
              id="button-border-radius"
              type="text"
              inputmode="decimal"
              placeholder="0.375rem"
              value={settings.buttons?.borderRadius ?? ''}
              oninput={(e) => updateButtonLength('borderRadius', e.currentTarget.value)}
              class="touch-target text-input"
            />
          </label>
          <label class="field-label" for="button-padding-y">
            <span class="label-text">{t('settings.buttons.paddingY')}</span>
            <input
              id="button-padding-y"
              type="text"
              inputmode="decimal"
              placeholder="0.75rem"
              value={settings.buttons?.paddingY ?? ''}
              oninput={(e) => updateButtonLength('paddingY', e.currentTarget.value)}
              class="touch-target text-input"
            />
          </label>
          <label class="field-label" for="button-padding-x">
            <span class="label-text">{t('settings.buttons.paddingX')}</span>
            <input
              id="button-padding-x"
              type="text"
              inputmode="decimal"
              placeholder="1.5rem"
              value={settings.buttons?.paddingX ?? ''}
              oninput={(e) => updateButtonLength('paddingX', e.currentTarget.value)}
              class="touch-target text-input"
            />
          </label>
        </div>
        <p class="buttons-hint">{t('settings.buttons.hint')}</p>
        {#if settings.buttons}
          <button type="button" class="touch-target btn-secondary" onclick={resetButtons}>
            {t('settings.buttons.reset')}
          </button>
        {/if}
      </div>
    </details>
  </div>

  <div class="settings-group">
    <h3 class="settings-group__title">{t('settings.group.settings')}</h3>

    <!-- Background -->
    <details class="settings-item" open>
      <summary class="settings-item__summary">{t('settings.background')}</summary>
      <div class="settings-item__body">
        <ColorControl
          label={t('settings.background.color')}
          value={backgroundColor()}
          {settings}
          onchange={updateBackgroundColor}
        />
        <fieldset class="background-gradient">
          <legend>{t('properties.gradient')}</legend>
          <ColorControl
            label={t('properties.gradientFrom')}
            value={currentGradient().from}
            {settings}
            onchange={(value: TokenOrValue<CssColor>) => updateGradient({ from: value })}
          />
          <ColorControl
            label={t('properties.gradientTo')}
            value={currentGradient().to}
            {settings}
            onchange={(value: TokenOrValue<CssColor>) => updateGradient({ to: value })}
          />
          <label class="field-label" for="background-gradient-angle">
            <span class="label-text">{t('properties.gradientAngle')}</span>
            <input
              id="background-gradient-angle"
              type="number"
              min="0"
              max="360"
              value={currentGradient().angle}
              oninput={(e) => {
                const value = Number(e.currentTarget.value);
                updateGradient({
                  angle: Math.min(360, Math.max(0, Number.isFinite(value) ? value : 0)),
                });
              }}
              class="touch-target text-input"
            />
          </label>
          {#if settings.background?.gradient}
            <button type="button" class="touch-target btn-secondary" onclick={clearGradient}>
              {t('properties.clearGradient')}
            </button>
          {/if}
        </fieldset>
      </div>
    </details>

    <!-- Layout & Styling -->
    <details class="settings-item" open>
      <summary class="settings-item__summary">{t('settings.layout')}</summary>
      <div class="settings-item__body">
        <div class="layout-field">
          <label class="field-label" for="layout-width">
            <span class="label-text">{t('settings.layout.containerWidth')}</span>
            <input
              id="layout-width"
              type="number"
              value={settings.layout.containerWidth}
              min="320"
              max="3840"
              oninput={(e) => updateLayoutWidth(Number(e.currentTarget.value))}
              class="touch-target text-input"
            />
          </label>
        </div>
        <div class="layout-field">
          <label class="field-label" for="layout-section-gap">
            <span class="label-text">{t('settings.layout.sectionGap')}</span>
            <input
              id="layout-section-gap"
              type="text"
              value={settings.layout.sectionGap}
              oninput={(e) => updateSectionGap(e.currentTarget.value)}
              class="touch-target text-input"
            />
          </label>
        </div>
        <div class="layout-grid">
          <label class="field-label" for="layout-tablet-breakpoint">
            <span class="label-text">{t('settings.layout.tabletBreakpoint')}</span>
            <input
              id="layout-tablet-breakpoint"
              type="number"
              min="1"
              value={settings.layout.breakpoints.tablet}
              oninput={(e) => updateBreakpoint('tablet', Number(e.currentTarget.value))}
              class="touch-target text-input"
            />
          </label>
          <label class="field-label" for="layout-mobile-breakpoint">
            <span class="label-text">{t('settings.layout.mobileBreakpoint')}</span>
            <input
              id="layout-mobile-breakpoint"
              type="number"
              min="1"
              value={settings.layout.breakpoints.mobile}
              oninput={(e) => updateBreakpoint('mobile', Number(e.currentTarget.value))}
              class="touch-target text-input"
            />
          </label>
        </div>
        <div class="layout-field">
          <label class="field-label" for="layout-radius">
            <span class="label-text">{t('settings.layout.borderRadius')}</span>
            <input
              id="layout-radius"
              type="text"
              value={settings.borderRadius}
              oninput={(e) => updateBorderRadius(e.currentTarget.value)}
              class="touch-target text-input"
            />
          </label>
        </div>
      </div>
    </details>
  </div>

  {#if onsave}
    <div class="settings-panel__footer">
      <button type="button" class="settings-save" onclick={() => void onsave?.()}>
        {t('settings.saveChanges')}
      </button>
    </div>
  {/if}
</aside>

<style>
  .settings-panel {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: var(--vz-editor-panel-padding);
    background: var(--vz-editor-bg-panel);
    color: var(--vz-editor-text-primary);
    border-right: none;
    width: 100%;
    max-width: none;
    flex-shrink: 0;
    overflow-y: auto;
    box-sizing: border-box;
    scrollbar-color: var(--vz-editor-border-strong) transparent;
  }

  .settings-panel__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .settings-panel__header h2 {
    margin: 0;
    font-size: var(--vz-editor-font-size-lg);
    font-weight: 600;
    color: var(--vz-editor-text-primary);
  }

  .settings-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .settings-group__title {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .settings-item {
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-md);
    background: var(--vz-editor-bg-panel);
    overflow: hidden;
  }

  .settings-item__summary {
    display: flex;
    align-items: center;
    min-height: var(--vz-editor-control-height);
    padding: 0.5rem 0.75rem;
    color: var(--vz-editor-text-primary);
    font-size: var(--vz-editor-font-size-sm);
    font-weight: 500;
    cursor: pointer;
    list-style: none;
    user-select: none;
  }

  .settings-item__summary:hover {
    background: var(--vz-editor-bg-hover);
  }

  .settings-item__summary::-webkit-details-marker {
    display: none;
  }

  .settings-item__summary::after {
    content: '›';
    margin-left: auto;
    color: var(--vz-editor-text-tertiary);
    font-size: 1rem;
    line-height: 1;
    transition: transform 0.15s ease;
  }

  .settings-item[open] > .settings-item__summary::after {
    transform: rotate(90deg);
  }

  .settings-item__summary:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: -2px;
  }

  .settings-item__body {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
    padding: 0.5rem 0.75rem 0.75rem;
    border-top: 1px solid var(--vz-editor-divider);
  }

  .settings-item__body .color-list,
  .settings-item__body .font-list {
    margin-bottom: 0.25rem;
  }

  .settings-panel__footer {
    margin-top: auto;
    padding-top: 0.5rem;
    border-top: 1px solid var(--vz-editor-divider);
  }

  .settings-save {
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 1rem;
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-md);
    font-weight: 500;
    line-height: var(--vz-editor-line-button);
    cursor: pointer;
  }

  .settings-save:hover {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .settings-save:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 2px;
  }

  .color-list,
  .font-list {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem 0;
  }

  .background-gradient {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0.75rem 0 0;
    padding: 0.625rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
  }

  .background-gradient legend {
    padding: 0 0.25rem;
    color: var(--vz-editor-text-secondary);
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
  }

  .buttons-lengths {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .buttons-hint {
    margin: 0;
    color: var(--vz-editor-text-tertiary);
    font-size: var(--vz-editor-font-size-xs);
    line-height: 1.5;
  }

  .layout-field {
    margin-bottom: 0.5rem;
  }

  .layout-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .color-row,
  .font-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    min-width: 0;
    margin-bottom: 0.5rem;
  }

  .color-row .field-label {
    min-width: 0;
  }

  .color-row .text-input,
  .font-row .text-input {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }

  .color-row .color-picker,
  .color-row .btn-danger {
    flex: 0 0 auto;
  }

  .font-row {
    flex-direction: column;
    align-items: stretch;
    background: var(--vz-editor-bg-field);
    padding: 0.75rem;
    border-radius: var(--vz-editor-radius-sm);
    border: 1px solid var(--vz-editor-divider);
  }

  .field-label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1;
    min-width: 0;
  }

  .label-text {
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    border: 0;
  }

  .touch-target {
    min-height: var(--vz-editor-control-height);
    min-width: var(--vz-editor-control-height);
    box-sizing: border-box;
    font-size: var(--vz-editor-font-size-sm);
  }

  .text-input {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 0 0.5rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
  }

  .text-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .text-input:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  .color-picker {
    cursor: pointer;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    padding: 2px;
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
  }

  .btn-primary {
    background: var(--vz-editor-primary);
    color: var(--vz-editor-on-primary);
    border: 1px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    padding: 0.5rem 1rem;
    font: inherit;
    font-weight: 500;
    cursor: pointer;
    width: 100%;
  }

  .btn-primary:hover {
    background: var(--vz-editor-primary-hover);
    border-color: var(--vz-editor-primary-hover);
  }

  .btn-danger {
    flex: 0 0 auto;
    background: var(--vz-editor-error-surface);
    color: var(--vz-editor-error-text);
    border: 1px solid var(--vz-editor-error);
    border-radius: var(--vz-editor-radius-sm);
    cursor: pointer;
  }

  .btn-danger:hover {
    background: var(--vz-editor-error-hover);
    color: var(--vz-editor-on-error);
  }

  .btn-secondary {
    min-height: var(--vz-editor-control-height);
    padding: 0 0.75rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 500;
    cursor: pointer;
  }

  .btn-secondary:hover {
    background: var(--vz-editor-bg-selected);
  }

  @media (max-width: 1024px) {
    .settings-panel {
      width: 100%;
      max-width: none;
      border-right: none;
      border-bottom: 1px solid var(--vz-editor-divider);
      overflow-y: visible;
    }
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .touch-target {
      min-height: 44px;
      min-width: 44px;
      font-size: var(--vz-editor-font-size-md);
    }

    .text-input {
      padding: 0 0.5rem;
    }
  }
</style>

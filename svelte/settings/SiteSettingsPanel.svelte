<script lang="ts">
  import type { GlobalSettings } from '../../core/types/global';
  import type {
    CssColor,
    CssFontFamily,
    FontWeight,
    TypographyValue,
  } from '../../core/types/styles';
  import { t } from '../i18n';
  import TypographyControl from '../controls/TypographyControl.svelte';

  interface Props {
    settings: GlobalSettings;
    onchange: (updated: GlobalSettings) => void;
    open?: boolean;
  }

  let { settings, onchange, open = true }: Props = $props();

  type TypographyRole = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'button';
  const TYPOGRAPHY_ROLES: TypographyRole[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'button'];
  let typographyRole = $state<TypographyRole>('h2');
  const typographyValue = $derived(
    settings.typographyPresets[typographyRole] ?? settings.typographyPresets.body,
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
</script>

<aside class="settings-panel" aria-label={t('settings.title')} hidden={!open}>
  <h2>{t('settings.title')}</h2>

  <!-- Colors Section -->
  <section class="settings-section">
    <h3>{t('settings.colors')}</h3>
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
  </section>

  <!-- Fonts Section -->
  <section class="settings-section">
    <h3>{t('settings.fonts')}</h3>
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
  </section>

  <!-- Typography -->
  <section class="settings-section">
    <h3>{t('settings.typography')}</h3>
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
  </section>

  <!-- Layout & Styling -->
  <section class="settings-section">
    <h3>{t('settings.layout')}</h3>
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
  </section>
</aside>

<style>
  .settings-panel {
    padding: 1rem;
    background: #f8fafc;
    border-right: 1px solid #e2e8f0;
    width: 320px;
    max-width: 380px;
    flex-shrink: 0;
    overflow-y: auto;
    box-sizing: border-box;
  }

  .settings-section {
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid #e2e8f0;
  }

  .color-list,
  .font-list {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem 0;
  }

  .color-row,
  .font-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .font-row {
    flex-direction: column;
    align-items: stretch;
    background: #ffffff;
    padding: 0.75rem;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
  }

  .field-label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1;
  }

  .label-text {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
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
    min-height: 32px;
    min-width: 32px;
    box-sizing: border-box;
    font-size: 0.8125rem;
  }

  .text-input {
    padding: 0.25rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
  }

  .color-picker {
    cursor: pointer;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    padding: 2px;
  }

  .btn-primary {
    background: #2563eb;
    color: white;
    border: none;
    border-radius: 4px;
    padding: 0.5rem 1rem;
    cursor: pointer;
    width: 100%;
  }

  .btn-danger {
    background: #fee2e2;
    color: #b91c1c;
    border: 1px solid #fca5a5;
    border-radius: 4px;
    cursor: pointer;
  }

  @media (max-width: 1024px) {
    .settings-panel {
      width: 100%;
      max-width: none;
      border-right: none;
      border-bottom: 1px solid #e2e8f0;
      overflow-y: visible;
    }
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .touch-target {
      min-height: 44px;
      min-width: 44px;
      font-size: 0.875rem;
    }

    .text-input {
      padding: 0.5rem;
    }
  }
</style>

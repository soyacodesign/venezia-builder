<script lang="ts">
  import type { TypographyValue, FontWeight, CssLength } from '../../core/types/styles';
  import type { GlobalSettings } from '../../core/types/global';

  interface Props {
    label: string;
    value?: TypographyValue;
    settings: GlobalSettings;
    onchange: (val: TypographyValue) => void;
  }

  let { label, value, settings, onchange }: Props = $props();

  const current: TypographyValue = $derived(value ?? settings.typographyPresets.body);

  function updateFontToken(tokenId: string): void {
    onchange({
      ...current,
      font: { source: 'global', tokenId },
    });
  }

  function updateSize(desktopSize: string): void {
    onchange({
      ...current,
      size: { ...current.size, desktop: desktopSize as CssLength },
    });
  }

  function updateResponsiveSize(target: 'tablet' | 'mobile', value: string): void {
    onchange({
      ...current,
      size: { ...current.size, [target]: value as CssLength },
    });
  }

  function updateWeight(weightVal: number): void {
    onchange({
      ...current,
      weight: weightVal as FontWeight,
    });
  }
</script>

<div class="control-group">
  <span class="control-label">{label}</span>

  <div class="field-row">
    <label class="sr-only" for={`typo-font-${label}`}>Font Token</label>
    <select
      id={`typo-font-${label}`}
      class="form-select touch-target"
      value={current.font.source === 'global' ? current.font.tokenId : ''}
      onchange={(e) => updateFontToken(e.currentTarget.value)}
    >
      {#each settings.fonts as f (f.id)}
        <option value={f.id}>{f.name} ({f.family})</option>
      {/each}
    </select>
  </div>

  <div class="field-row-grid">
    <div class="field-col">
      <label class="field-sublabel" for={`typo-size-${label}`}>Size</label>
      <input
        id={`typo-size-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.size.desktop}
        oninput={(e) => updateSize(e.currentTarget.value)}
        placeholder="1rem"
      />
    </div>

    <div class="field-col">
      <label class="field-sublabel" for={`typo-tablet-${label}`}>Tablet size</label>
      <input
        id={`typo-tablet-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.size.tablet ?? ''}
        oninput={(e) => updateResponsiveSize('tablet', e.currentTarget.value)}
        placeholder="inherit"
      />
    </div>

    <div class="field-col">
      <label class="field-sublabel" for={`typo-mobile-${label}`}>Mobile size</label>
      <input
        id={`typo-mobile-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.size.mobile ?? ''}
        oninput={(e) => updateResponsiveSize('mobile', e.currentTarget.value)}
        placeholder="inherit"
      />
    </div>

    <div class="field-col">
      <label class="field-sublabel" for={`typo-weight-${label}`}>Weight</label>
      <select
        id={`typo-weight-${label}`}
        class="form-select touch-target"
        value={current.weight}
        onchange={(e) => updateWeight(Number(e.currentTarget.value))}
      >
        <option value={400}>Regular (400)</option>
        <option value={500}>Medium (500)</option>
        <option value={600}>SemiBold (600)</option>
        <option value={700}>Bold (700)</option>
      </select>
    </div>
  </div>
</div>

<style>
  .control-group {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .control-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .field-row {
    width: 100%;
  }

  .field-row-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.375rem;
  }

  .field-col {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .field-sublabel {
    font-size: 0.6875rem;
    color: #64748b;
  }

  .touch-target {
    min-height: 32px;
    box-sizing: border-box;
  }

  .form-select,
  .form-input {
    width: 100%;
    min-height: 32px;
    padding: 0.25rem 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    font-size: 0.8125rem;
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

  @media (max-width: 1024px), (pointer: coarse) {
    .control-group {
      gap: 0.5rem;
    }

    .control-label {
      font-size: 0.8125rem;
    }

    .field-row-grid {
      gap: 0.5rem;
    }

    .field-col {
      gap: 0.25rem;
    }

    .field-sublabel {
      font-size: 0.75rem;
    }

    .touch-target,
    .form-select,
    .form-input {
      min-height: 44px;
    }

    .form-select,
    .form-input {
      padding: 0.5rem;
      font-size: 0.875rem;
    }
  }
</style>

<script lang="ts">
  import type { BorderStyle, CssLength, TokenOrValue, CssColor } from '../../core/types/styles';
  import type { GlobalSettings } from '../../core/types/global';

  interface BorderValue {
    width: CssLength;
    style: BorderStyle;
    color: TokenOrValue<CssColor>;
  }

  interface Props {
    label: string;
    value?: BorderValue;
    settings: GlobalSettings;
    onchange: (val: BorderValue) => void;
  }

  let { label, value, settings, onchange }: Props = $props();

  const defaultColorToken = $derived(settings.colors[0]?.id ?? 'primary');

  const current: BorderValue = $derived(
    value ?? {
      width: '1px',
      style: 'solid',
      color: { source: 'global', tokenId: defaultColorToken },
    },
  );

  function updateWidth(w: string): void {
    onchange({
      ...current,
      width: w as CssLength,
    });
  }

  function updateStyle(s: string): void {
    onchange({
      ...current,
      style: s as BorderStyle,
    });
  }

  function updateColorToken(tokenId: string): void {
    onchange({
      ...current,
      color: { source: 'global', tokenId },
    });
  }
</script>

<div class="control-group">
  <span class="control-label">{label}</span>

  <div class="border-fields-grid">
    <div class="field-col">
      <label class="field-sublabel" for={`border-width-${label}`}>Width</label>
      <input
        id={`border-width-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.width}
        oninput={(e) => updateWidth(e.currentTarget.value)}
        placeholder="1px"
      />
    </div>

    <div class="field-col">
      <label class="field-sublabel" for={`border-style-${label}`}>Style</label>
      <select
        id={`border-style-${label}`}
        class="form-select touch-target"
        value={current.style}
        onchange={(e) => updateStyle(e.currentTarget.value)}
      >
        <option value="none">none</option>
        <option value="solid">solid</option>
        <option value="dashed">dashed</option>
        <option value="dotted">dotted</option>
        <option value="double">double</option>
      </select>
    </div>

    <div class="field-col">
      <label class="field-sublabel" for={`border-color-${label}`}>Color Token</label>
      <select
        id={`border-color-${label}`}
        class="form-select touch-target"
        value={current.color.source === 'global' ? current.color.tokenId : ''}
        onchange={(e) => updateColorToken(e.currentTarget.value)}
      >
        {#each settings.colors as c (c.id)}
          <option value={c.id}>{c.name}</option>
        {/each}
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
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .border-fields-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1.2fr;
    gap: 0.375rem;
  }

  .field-col {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .field-sublabel {
    font-size: var(--vz-editor-font-size-xs);
    color: var(--vz-editor-text-tertiary);
  }

  .touch-target {
    min-height: var(--vz-editor-control-height);
    box-sizing: border-box;
  }

  .form-input,
  .form-select {
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.375rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    color-scheme: dark;
  }

  .form-input:focus,
  .form-select:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .form-input:focus-visible,
  .form-select:focus-visible {
    outline: 2px solid var(--vz-editor-focus-ring);
    outline-offset: 1px;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .control-group {
      gap: 0.5rem;
    }

    .control-label {
      font-size: var(--vz-editor-font-size-sm);
    }

    .border-fields-grid {
      gap: 0.5rem;
    }

    .field-col {
      gap: 0.25rem;
    }

    .touch-target,
    .form-input,
    .form-select {
      min-height: 44px;
    }

    .form-input,
    .form-select {
      padding: 0 0.5rem;
      font-size: var(--vz-editor-font-size-sm);
    }
  }
</style>

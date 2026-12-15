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
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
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
    font-size: 0.6875rem;
    color: #64748b;
  }

  .touch-target {
    min-height: 32px;
    box-sizing: border-box;
  }

  .form-input,
  .form-select {
    width: 100%;
    min-height: 32px;
    padding: 0.25rem 0.375rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    font-size: 0.75rem;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .control-group {
      gap: 0.5rem;
    }

    .control-label {
      font-size: 0.8125rem;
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
      padding: 0.4rem;
      font-size: 0.8125rem;
    }
  }
</style>

<script lang="ts">
  import type { SpacingValue, CssLength } from '../../core/types/styles';

  interface Props {
    label: string;
    value?: SpacingValue;
    onchange: (val: SpacingValue) => void;
  }

  let { label, value, onchange }: Props = $props();

  const current: SpacingValue = $derived(
    value ?? {
      top: '0px',
      right: '0px',
      bottom: '0px',
      left: '0px',
    },
  );

  function updateSide(side: keyof SpacingValue, val: string): void {
    onchange({
      ...current,
      [side]: val as CssLength,
    });
  }
</script>

<div class="control-group">
  <span class="control-label">{label}</span>

  <div class="spacing-grid">
    <div class="spacing-field">
      <label class="field-sublabel" for={`spacing-top-${label}`}>Top</label>
      <input
        id={`spacing-top-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.top}
        oninput={(e) => updateSide('top', e.currentTarget.value)}
        placeholder="0px"
      />
    </div>

    <div class="spacing-field">
      <label class="field-sublabel" for={`spacing-right-${label}`}>Right</label>
      <input
        id={`spacing-right-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.right}
        oninput={(e) => updateSide('right', e.currentTarget.value)}
        placeholder="0px"
      />
    </div>

    <div class="spacing-field">
      <label class="field-sublabel" for={`spacing-bottom-${label}`}>Bottom</label>
      <input
        id={`spacing-bottom-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.bottom}
        oninput={(e) => updateSide('bottom', e.currentTarget.value)}
        placeholder="0px"
      />
    </div>

    <div class="spacing-field">
      <label class="field-sublabel" for={`spacing-left-${label}`}>Left</label>
      <input
        id={`spacing-left-${label}`}
        type="text"
        class="form-input touch-target"
        value={current.left}
        oninput={(e) => updateSide('left', e.currentTarget.value)}
        placeholder="0px"
      />
    </div>
  </div>
</div>

<style>
  .control-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .control-label {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #334155;
  }

  .spacing-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.375rem;
  }

  .spacing-field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    align-items: center;
  }

  .field-sublabel {
    font-size: 0.6875rem;
    color: #64748b;
    text-transform: uppercase;
  }

  .touch-target {
    min-height: 44px;
    box-sizing: border-box;
  }

  .form-input {
    width: 100%;
    padding: 0.375rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    font-size: 0.8125rem;
    text-align: center;
  }
</style>

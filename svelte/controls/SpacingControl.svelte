<script lang="ts">
  import type { SpacingValue, CssLength } from '../../core/types/styles';
  import { Link2, Unlink2 } from '@lucide/svelte';
  import { t } from '../i18n';

  interface Props {
    label: string;
    value?: SpacingValue;
    onchange: (val: SpacingValue) => void;
  }

  let { label, value, onchange }: Props = $props();
  let linked = $state(false);

  const current: SpacingValue = $derived(
    value ?? {
      top: '0px',
      right: '0px',
      bottom: '0px',
      left: '0px',
    },
  );

  function updateSide(side: keyof SpacingValue, val: string): void {
    if (linked) {
      onchange({
        top: val as CssLength,
        right: val as CssLength,
        bottom: val as CssLength,
        left: val as CssLength,
      });
      return;
    }
    onchange({
      ...current,
      [side]: val as CssLength,
    });
  }
</script>

<div class="control-group">
  <div class="control-header">
    <span class="control-label">{label}</span>
    <button
      type="button"
      class="link-sides"
      class:is-active={linked}
      aria-pressed={linked}
      aria-label={linked ? t('spacing.unlink') : t('spacing.link')}
      title={linked ? t('spacing.unlink') : t('spacing.link')}
      onclick={() => (linked = !linked)}
    >
      {#if linked}
        <Link2 size={16} aria-hidden="true" />
      {:else}
        <Unlink2 size={16} aria-hidden="true" />
      {/if}
    </button>
  </div>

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
    gap: 0.375rem;
  }

  .control-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .control-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .link-sides {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    background: #ffffff;
    color: #475569;
    cursor: pointer;
  }

  .link-sides:hover {
    background: #f1f5f9;
  }

  .link-sides.is-active {
    border-color: #2563eb;
    background: #eff6ff;
    color: #1d4ed8;
  }

  .spacing-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.25rem;
  }

  .spacing-field {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    align-items: center;
  }

  .field-sublabel {
    font-size: 0.6875rem;
    color: #64748b;
    text-transform: uppercase;
  }

  .touch-target {
    min-height: 32px;
    box-sizing: border-box;
  }

  .form-input {
    width: 100%;
    min-height: 32px;
    padding: 0.25rem;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    font-size: 0.75rem;
    text-align: center;
  }

  @media (max-width: 1024px), (pointer: coarse) {
    .control-group {
      gap: 0.5rem;
    }

    .control-label {
      font-size: 0.8125rem;
    }

    .link-sides {
      width: 44px;
      height: 44px;
    }

    .spacing-grid {
      gap: 0.375rem;
    }

    .field-sublabel {
      font-size: 0.75rem;
    }

    .touch-target,
    .form-input {
      min-height: 44px;
    }

    .form-input {
      padding: 0.375rem;
      font-size: 0.8125rem;
    }
  }
</style>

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
    font-size: var(--vz-editor-font-size-xs);
    font-weight: 600;
    color: var(--vz-editor-text-secondary);
  }

  .link-sides {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-raised);
    color: var(--vz-editor-text-secondary);
    cursor: pointer;
  }

  .link-sides:hover {
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-text-primary);
  }

  .link-sides.is-active {
    border-color: var(--vz-editor-primary);
    background: var(--vz-editor-bg-selected);
    color: var(--vz-editor-accent-fg);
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
    font-size: var(--vz-editor-font-size-xs);
    color: var(--vz-editor-text-tertiary);
    text-transform: uppercase;
  }

  .touch-target {
    min-height: var(--vz-editor-control-height);
    box-sizing: border-box;
  }

  .form-input {
    width: 100%;
    min-height: var(--vz-editor-control-height);
    padding: 0 0.25rem;
    border: 1px solid var(--vz-editor-divider);
    border-radius: var(--vz-editor-radius-sm);
    background: var(--vz-editor-bg-field);
    color: var(--vz-editor-text-primary);
    font: inherit;
    font-size: var(--vz-editor-font-size-xs);
    text-align: center;
  }

  .form-input:focus {
    border-color: var(--vz-editor-primary);
    outline: none;
  }

  .form-input:focus-visible {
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

    .link-sides {
      width: 44px;
      height: 44px;
    }

    .spacing-grid {
      gap: 0.375rem;
    }

    .field-sublabel {
      font-size: var(--vz-editor-font-size-xs);
    }

    .touch-target,
    .form-input {
      min-height: 44px;
    }

    .form-input {
      padding: 0 0.375rem;
      font-size: var(--vz-editor-font-size-sm);
    }
  }
</style>

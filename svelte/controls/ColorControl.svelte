<script lang="ts">
  import type { TokenOrValue, CssColor } from '../../core/types/styles';
  import type { GlobalSettings } from '../../core/types/global';

  interface Props {
    label: string;
    value?: TokenOrValue<CssColor>;
    settings: GlobalSettings;
    onchange: (val: TokenOrValue<CssColor>) => void;
  }

  let { label, value, settings, onchange }: Props = $props();

  let mode = $derived(value?.source ?? 'global');
  let currentTokenId = $derived(
    value?.source === 'global' ? value.tokenId : (settings.colors[0]?.id ?? ''),
  );
  let currentCustomVal = $derived(value?.source === 'custom' ? value.value : '#000000');

  function handleModeChange(newMode: 'global' | 'custom'): void {
    if (newMode === 'global') {
      const defaultToken = settings.colors[0]?.id ?? '';
      onchange({ source: 'global', tokenId: defaultToken });
    } else {
      onchange({ source: 'custom', value: '#000000' as CssColor });
    }
  }

  function handleTokenSelect(tokenId: string): void {
    onchange({ source: 'global', tokenId });
  }

  function handleCustomInput(color: string): void {
    onchange({ source: 'custom', value: color as CssColor });
  }
</script>

<div class="control-group">
  <div class="control-header">
    <span class="control-label">{label}</span>
    <div class="mode-toggle">
      <button
        type="button"
        class={`toggle-btn ${mode === 'global' ? 'active' : ''}`}
        onclick={() => handleModeChange('global')}
      >
        Global
      </button>
      <button
        type="button"
        class={`toggle-btn ${mode === 'custom' ? 'active' : ''}`}
        onclick={() => handleModeChange('custom')}
      >
        Custom
      </button>
    </div>
  </div>

  <div class="control-body">
    {#if mode === 'global'}
      <label class="sr-only" for={`token-select-${label}`}>Select Global Color Token</label>
      <select
        id={`token-select-${label}`}
        class="form-select touch-target"
        value={currentTokenId}
        onchange={(e) => handleTokenSelect(e.currentTarget.value)}
      >
        {#each settings.colors as c (c.id)}
          <option value={c.id}>{c.name} ({c.value})</option>
        {/each}
      </select>
    {:else}
      <div class="custom-color-row">
        <label class="sr-only" for={`color-picker-${label}`}>Pick Color</label>
        <input
          id={`color-picker-${label}`}
          type="color"
          class="color-picker touch-target"
          value={currentCustomVal}
          oninput={(e) => handleCustomInput(e.currentTarget.value)}
        />
        <label class="sr-only" for={`color-hex-${label}`}>Color Hex</label>
        <input
          id={`color-hex-${label}`}
          type="text"
          class="form-input touch-target"
          value={currentCustomVal}
          oninput={(e) => handleCustomInput(e.currentTarget.value)}
        />
      </div>
    {/if}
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
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
  }

  .control-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #475569;
  }

  .mode-toggle {
    display: flex;
    background: #e2e8f0;
    border-radius: 4px;
    padding: 2px;
  }

  .toggle-btn {
    min-height: 26px;
    border: none;
    background: transparent;
    padding: 0.125rem 0.5rem;
    font-size: 0.75rem;
    font-weight: 500;
    border-radius: 3px;
    cursor: pointer;
    color: #475569;
  }

  .toggle-btn.active {
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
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

  .custom-color-row {
    display: flex;
    gap: 0.375rem;
    align-items: center;
  }

  .color-picker {
    width: 32px;
    height: 32px;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    padding: 2px;
    cursor: pointer;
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

    .toggle-btn {
      min-height: 44px;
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

    .color-picker {
      width: 44px;
      height: 44px;
    }
  }
</style>

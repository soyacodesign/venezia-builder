// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import BorderControl from './BorderControl.svelte';
import { createDefaultSettings } from '../../core/page/defaultSettings';

describe('svelte/controls/BorderControl', () => {
  const settings = createDefaultSettings();

  it('renders width, style and color token controls', () => {
    render(BorderControl, {
      label: 'Block Border',
      value: {
        width: '2px',
        style: 'dashed',
        color: { source: 'global', tokenId: 'primary' },
      },
      settings,
      onchange: vi.fn(),
    });

    const widthInput = screen.getByLabelText('Width') as HTMLInputElement;
    expect(widthInput.value).toBe('2px');

    const styleSelect = screen.getByLabelText('Style') as HTMLSelectElement;
    expect(styleSelect.value).toBe('dashed');
  });

  it('fires onchange when style select is changed', async () => {
    const onchange = vi.fn();
    render(BorderControl, {
      label: 'Border',
      value: {
        width: '1px',
        style: 'solid',
        color: { source: 'global', tokenId: 'primary' },
      },
      settings,
      onchange,
    });

    const styleSelect = screen.getByLabelText('Style');
    await fireEvent.change(styleSelect, { target: { value: 'dotted' } });

    expect(onchange).toHaveBeenCalled();
  });
});

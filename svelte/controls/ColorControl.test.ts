// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ColorControl from './ColorControl.svelte';
import { createDefaultSettings } from '../../core/page/defaultSettings';

describe('svelte/controls/ColorControl', () => {
  const settings = createDefaultSettings();

  it('renders with global token select by default', () => {
    render(ColorControl, {
      label: 'Background Color',
      value: { source: 'global', tokenId: 'primary' },
      settings,
      onchange: vi.fn(),
    });

    const select = screen.getByLabelText(/Select Global Color Token/i) as HTMLSelectElement;
    expect(select.value).toBe('primary');
  });

  it('switches between Global and Custom mode and fires onchange', async () => {
    const onchange = vi.fn();
    render(ColorControl, {
      label: 'Text Color',
      value: { source: 'global', tokenId: 'primary' },
      settings,
      onchange,
    });

    const customBtn = screen.getByText('Custom');
    await fireEvent.click(customBtn);

    expect(onchange).toHaveBeenCalledWith({
      source: 'custom',
      value: '#000000',
    });
  });
});

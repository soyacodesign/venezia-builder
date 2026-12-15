// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import SpacingControl from './SpacingControl.svelte';

describe('svelte/controls/SpacingControl', () => {
  it('renders all 4 side inputs with given spacing values', () => {
    render(SpacingControl, {
      label: 'Padding',
      value: { top: '10px', right: '15px', bottom: '20px', left: '25px' },
      onchange: vi.fn(),
    });

    const topInput = screen.getByLabelText('Top') as HTMLInputElement;
    expect(topInput.value).toBe('10px');

    const rightInput = screen.getByLabelText('Right') as HTMLInputElement;
    expect(rightInput.value).toBe('15px');
  });

  it('triggers onchange callback when a side input is modified', async () => {
    const onchange = vi.fn();
    render(SpacingControl, {
      label: 'Padding',
      value: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      onchange,
    });

    const topInput = screen.getByLabelText('Top');
    await fireEvent.input(topInput, { target: { value: '2rem' } });

    expect(onchange).toHaveBeenCalledWith({
      top: '2rem',
      right: '0px',
      bottom: '0px',
      left: '0px',
    });
  });

  it('links all sides when the link toggle is active', async () => {
    const onchange = vi.fn();
    render(SpacingControl, {
      label: 'Padding',
      value: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      onchange,
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Link sides' }));
    expect(screen.getByRole('button', { name: 'Unlink sides' })).toBeTruthy();

    await fireEvent.input(screen.getByLabelText('Top'), { target: { value: '12px' } });

    expect(onchange).toHaveBeenCalledWith({
      top: '12px',
      right: '12px',
      bottom: '12px',
      left: '12px',
    });
  });
});

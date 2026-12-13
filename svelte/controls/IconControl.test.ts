// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import IconControl from './IconControl.svelte';

describe('IconControl', () => {
  it('renders select with available options and current selection', () => {
    const onchange = vi.fn();
    const { getByLabelText, getByTestId } = render(IconControl, {
      props: {
        label: 'Button Icon',
        value: 'check',
        onchange,
      },
    });

    const select = getByLabelText('Button Icon') as HTMLSelectElement;
    expect(select.value).toBe('check');
    const preview = getByTestId('icon-preview');
    expect(preview.querySelector('svg')).not.toBeNull();
  });

  it('calls onchange when selecting another icon', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(IconControl, {
      props: {
        label: 'Button Icon',
        value: 'check',
        onchange,
      },
    });

    const select = getByLabelText('Button Icon');
    await fireEvent.change(select, { target: { value: 'star' } });

    expect(onchange).toHaveBeenCalledWith('star');
  });
});

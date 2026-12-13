// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import RepeaterControl from './RepeaterControl.svelte';

describe('RepeaterControl', () => {
  const mockItems = [
    { id: '1', title: 'First' },
    { id: '2', title: 'Second' },
  ];

  it('renders list of items and add button', () => {
    const onchange = vi.fn();
    const newItemFactory = vi.fn(() => ({ id: '3', title: 'Third' }));

    const { getAllByTestId, getByLabelText } = render(RepeaterControl, {
      props: {
        label: 'Features',
        items: mockItems,
        onchange,
        newItemFactory,
      },
    });

    expect(getAllByTestId('repeater-item')).toHaveLength(2);
    expect(getByLabelText('Add item')).not.toBeNull();
  });

  it('calls onchange with new item when Add is clicked', async () => {
    const onchange = vi.fn();
    const newItemFactory = vi.fn(() => ({ id: '3', title: 'Third' }));

    const { getByLabelText } = render(RepeaterControl, {
      props: {
        label: 'Features',
        items: mockItems,
        onchange,
        newItemFactory,
      },
    });

    await fireEvent.click(getByLabelText('Add item'));
    expect(newItemFactory).toHaveBeenCalled();
    expect(onchange).toHaveBeenCalledWith([...mockItems, { id: '3', title: 'Third' }]);
  });

  it('removes item when remove button is clicked', async () => {
    const onchange = vi.fn();
    const newItemFactory = vi.fn(() => ({ id: '3', title: 'Third' }));

    const { getByLabelText } = render(RepeaterControl, {
      props: {
        label: 'Features',
        items: mockItems,
        onchange,
        newItemFactory,
      },
    });

    await fireEvent.click(getByLabelText('Remove item 1'));
    expect(onchange).toHaveBeenCalledWith([mockItems[1]]);
  });
});

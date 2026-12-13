// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SchemaRepeater from './SchemaRepeater.svelte';
import type { PropertySchema } from '../../core/types/schema';

const repeaterProperty: PropertySchema = {
  name: 'items',
  label: 'Items',
  type: 'repeater',
  itemFields: [{ name: 'title', label: 'Title', type: 'text', defaultValue: 'Default' }],
};

describe('svelte/editor/SchemaRepeater', () => {
  it('renders items and emits field changes', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(SchemaRepeater, {
      props: {
        property: repeaterProperty,
        items: [{ id: 'item-1', title: 'One' }],
        onchange,
      },
    });

    const input = getByLabelText('Title') as HTMLInputElement;
    expect(input.value).toBe('One');

    await fireEvent.input(input, { target: { value: 'Two' } });
    expect(onchange).toHaveBeenCalledWith([{ id: 'item-1', title: 'Two' }]);
  });

  it('adds a new item with field defaults', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(SchemaRepeater, {
      props: { property: repeaterProperty, items: [], onchange },
    });

    await fireEvent.click(getByLabelText('Add item'));

    expect(onchange).toHaveBeenCalledTimes(1);
    const items = onchange.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(items).toHaveLength(1);
    expect(items[0]?.['title']).toBe('Default');
    expect(typeof items[0]?.['id']).toBe('string');
  });

  it('shows nested item errors and repeater-level errors', () => {
    const { getByLabelText, getByText } = render(SchemaRepeater, {
      props: {
        property: repeaterProperty,
        items: [{ id: 'item-1', title: 'One' }],
        onchange: vi.fn(),
        errors: new Map([
          ['0.title', 'Check this field.'],
          ['items', 'This value is not allowed.'],
        ]),
      },
    });

    expect(getByText('Check this field.')).toBeTruthy();
    expect(getByText('This value is not allowed.')).toBeTruthy();
    expect(getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
  });
});

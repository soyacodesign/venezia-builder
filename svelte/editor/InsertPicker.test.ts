// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import InsertPicker from './InsertPicker.svelte';

describe('InsertPicker', () => {
  it('filters widgets and inserts at the requested position', async () => {
    const oninsert = vi.fn();
    const onclose = vi.fn();
    const { getByRole, getByLabelText, queryByLabelText } = render(InsertPicker, {
      props: { open: true, parentId: 'container_1', index: 2, onclose, oninsert },
    });

    const search = getByRole('searchbox', { name: 'Search widgets' });
    await fireEvent.input(search, { target: { value: 'faq' } });

    expect(getByLabelText('Add FAQ block')).toBeTruthy();
    expect(queryByLabelText('Add Hero block')).toBeNull();

    await fireEvent.click(getByLabelText('Add FAQ block'));

    expect(oninsert).toHaveBeenCalledWith('faq', 'container_1', 2);
    expect(onclose).toHaveBeenCalled();
  });
});

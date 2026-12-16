// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ContainerEditor from './ContainerEditor.svelte';

describe('ContainerEditor', () => {
  it('renders Elementor-style layout defaults and emits select changes', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(ContainerEditor, { props: { content: {}, onchange } });

    expect((getByLabelText('Direction') as HTMLSelectElement).value).toBe('column');
    expect((getByLabelText('Content width') as HTMLSelectElement).value).toBe('boxed');
    expect((getByLabelText('Width') as HTMLInputElement).value).toBe('100%');
    expect((getByLabelText('Justify content') as HTMLSelectElement).value).toBe('flex-start');
    expect((getByLabelText('Align items') as HTMLSelectElement).value).toBe('stretch');
    expect((getByLabelText('Wrap') as HTMLSelectElement).value).toBe('nowrap');

    await fireEvent.change(getByLabelText('Direction'), { target: { value: 'row' } });
    expect(onchange).toHaveBeenCalledWith({ direction: 'row' });

    await fireEvent.change(getByLabelText('Content width'), { target: { value: 'full' } });
    expect(onchange).toHaveBeenCalledWith({ contentWidth: 'full' });

    await fireEvent.change(getByLabelText('Justify content'), {
      target: { value: 'space-between' },
    });
    expect(onchange).toHaveBeenCalledWith({ justifyContent: 'space-between' });

    await fireEvent.change(getByLabelText('Align items'), { target: { value: 'center' } });
    expect(onchange).toHaveBeenCalledWith({ alignItems: 'center' });

    await fireEvent.change(getByLabelText('Wrap'), { target: { value: 'wrap' } });
    expect(onchange).toHaveBeenCalledWith({ wrap: 'wrap' });

    await fireEvent.change(getByLabelText('Align content'), { target: { value: 'flex-end' } });
    expect(onchange).toHaveBeenCalledWith({ alignContent: 'flex-end' });
  });

  it('emits custom lengths and removes optional empty lengths', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(ContainerEditor, {
      props: {
        content: {
          direction: 'row',
          width: '50%',
          minHeight: '320px',
          gapRow: '1rem',
          gapColumn: '24px',
        },
        onchange,
      },
    });

    expect((getByLabelText('Direction') as HTMLSelectElement).value).toBe('row');
    expect((getByLabelText('Width') as HTMLInputElement).value).toBe('50%');
    expect((getByLabelText('Min height') as HTMLInputElement).value).toBe('320px');
    expect((getByLabelText('Row gap') as HTMLInputElement).value).toBe('1rem');

    await fireEvent.input(getByLabelText('Width'), { target: { value: '35%' } });
    expect(onchange).toHaveBeenCalledWith({ width: '35%' });

    await fireEvent.input(getByLabelText('Min height'), { target: { value: '' } });
    expect(onchange).toHaveBeenCalledWith({ minHeight: undefined });

    await fireEvent.input(getByLabelText('Column gap'), { target: { value: '12px' } });
    expect(onchange).toHaveBeenCalledWith({ gapColumn: '12px' });
  });
});

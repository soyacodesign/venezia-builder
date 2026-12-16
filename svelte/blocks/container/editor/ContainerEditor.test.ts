// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, within } from '@testing-library/svelte';
import ContainerEditor from './ContainerEditor.svelte';

describe('ContainerEditor', () => {
  it('renders Elementor-style container controls and emits changes', async () => {
    const onchange = vi.fn();
    const { getByLabelText, getByRole, getByText } = render(ContainerEditor, {
      props: { content: {}, onchange },
    });

    expect(getByText('Flexbox')).toBeTruthy();
    expect(getByText('Container')).toBeTruthy();
    expect(getByText('Elements')).toBeTruthy();
    expect(getByText('Additional options')).toBeTruthy();

    expect((getByLabelText('Content width') as HTMLSelectElement).value).toBe('boxed');
    const width = getByLabelText('Width') as HTMLInputElement;
    expect(width.value).toBe('100');
    expect((getByLabelText('Width unit') as HTMLSelectElement).value).toBe('%');

    const direction = getByRole('group', { name: 'Direction' });
    expect(
      within(direction).getByRole('button', { name: 'Column' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await fireEvent.click(within(direction).getByRole('button', { name: 'Row' }));
    expect(onchange).toHaveBeenCalledWith({ direction: 'row' });

    await fireEvent.change(getByLabelText('Content width'), { target: { value: 'full' } });
    expect(onchange).toHaveBeenCalledWith({ contentWidth: 'full' });

    const justify = getByRole('group', { name: 'Justify content' });
    await fireEvent.click(within(justify).getByRole('button', { name: 'Space between' }));
    expect(onchange).toHaveBeenCalledWith({ justifyContent: 'space-between' });

    const align = getByRole('group', { name: 'Align items' });
    expect(
      within(align).getByRole('button', { name: 'Stretch' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await fireEvent.click(within(align).getByRole('button', { name: 'Center' }));
    expect(onchange).toHaveBeenCalledWith({ alignItems: 'center' });

    const wrap = getByRole('group', { name: 'Wrap' });
    await fireEvent.click(within(wrap).getByRole('button', { name: 'Wrap' }));
    expect(onchange).toHaveBeenCalledWith({ wrap: 'wrap' });

    await fireEvent.click(getByText('Additional options'));
    const alignContent = getByRole('group', { name: 'Align content' });
    await fireEvent.click(within(alignContent).getByRole('button', { name: 'End' }));
    expect(onchange).toHaveBeenCalledWith({ alignContent: 'flex-end' });
  });

  it('emits lengths with units, clears optional lengths and links gaps', async () => {
    const onchange = vi.fn();
    const { getByLabelText, getByRole } = render(ContainerEditor, {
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

    const direction = getByRole('group', { name: 'Direction' });
    expect(
      within(direction).getByRole('button', { name: 'Row' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect((getByLabelText('Width') as HTMLInputElement).value).toBe('50');
    expect((getByLabelText('Width unit') as HTMLSelectElement).value).toBe('%');
    expect((getByLabelText('Min height') as HTMLInputElement).value).toBe('320');
    expect((getByLabelText('Min height unit') as HTMLSelectElement).value).toBe('px');
    expect((getByLabelText('Row gap') as HTMLInputElement).value).toBe('1rem');
    expect((getByLabelText('Column gap') as HTMLInputElement).value).toBe('24px');

    await fireEvent.input(getByLabelText('Width'), { target: { value: '35' } });
    expect(onchange).toHaveBeenCalledWith({ width: '35%' });

    await fireEvent.change(getByLabelText('Width unit'), { target: { value: 'px' } });
    expect(onchange).toHaveBeenCalledWith({ width: '50px' });

    await fireEvent.input(getByLabelText('Min height'), { target: { value: '' } });
    expect(onchange).toHaveBeenCalledWith({ minHeight: undefined });

    await fireEvent.change(getByLabelText('Min height unit'), { target: { value: 'rem' } });
    expect(onchange).toHaveBeenCalledWith({ minHeight: '320rem' });

    await fireEvent.input(getByLabelText('Column gap'), { target: { value: '12px' } });
    expect(onchange).toHaveBeenCalledWith({ gapColumn: '12px' });

    await fireEvent.click(getByRole('button', { name: 'Link sides' }));
    await fireEvent.input(getByLabelText('Row gap'), { target: { value: '2rem' } });
    expect(onchange).toHaveBeenLastCalledWith({ gapRow: '2rem', gapColumn: '2rem' });
  });

  it('writes tablet and mobile layout overrides into content.responsive', async () => {
    const onchange = vi.fn();
    const { getByRole, getByText, getByLabelText, rerender } = render(ContainerEditor, {
      props: {
        content: {
          direction: 'row',
          width: '50%',
          responsive: { tablet: { direction: 'column' } },
        },
        onchange,
        device: 'tablet',
      },
    });

    expect(getByText(/Editing Tablet layout/)).toBeTruthy();
    const direction = getByRole('group', { name: 'Direction' });
    expect(
      within(direction).getByRole('button', { name: 'Column' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await fireEvent.click(within(direction).getByRole('button', { name: 'Row' }));
    expect(onchange).toHaveBeenLastCalledWith({ responsive: { tablet: { direction: 'row' } } });

    await rerender({
      content: { direction: 'row', width: '50%' },
      onchange,
      device: 'mobile',
    });
    expect(getByText(/Editing Mobile layout/)).toBeTruthy();
    await fireEvent.input(getByLabelText('Width'), { target: { value: '90' } });
    expect(onchange).toHaveBeenLastCalledWith({ responsive: { mobile: { width: '90%' } } });
  });
});

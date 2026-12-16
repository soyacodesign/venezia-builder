// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import BlockPalette from './BlockPalette.svelte';
import { setLocale } from '../i18n';

describe('BlockPalette', () => {
  afterEach(() => {
    setLocale('en');
  });

  it('renders the compact widget grid and triggers onadd', async () => {
    const onadd = vi.fn();
    const { getByLabelText, getByText } = render(BlockPalette, {
      props: { onadd },
    });

    for (const toggle of Array.from(document.querySelectorAll('.block-palette__group-toggle'))) {
      if (toggle.getAttribute('aria-expanded') === 'false') {
        await fireEvent.click(toggle);
      }
    }

    expect(getByText('Elements')).toBeTruthy();
    expect(getByText('Widgets')).toBeTruthy();
    expect(getByText('Hero')).toBeTruthy();
    const widgets = document.querySelectorAll('.block-palette__widget');
    expect(widgets.length).toBe(35);

    const btn = getByLabelText('Add Hero block') as HTMLButtonElement;
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-label')).toBe('Add Hero block');
    await fireEvent.click(btn);

    expect(onadd).toHaveBeenCalledWith('hero');
  });

  it('filters widgets as the user searches', async () => {
    const { getByRole, getByLabelText, queryByLabelText } = render(BlockPalette, {
      props: { onadd: vi.fn() },
    });

    const search = getByRole('searchbox', { name: 'Search widgets' });
    await fireEvent.input(search, { target: { value: 'faq' } });

    expect(getByLabelText('Add FAQ block')).toBeTruthy();
    expect(queryByLabelText('Add Hero block')).toBeNull();
  });

  it('collapses and expands widget categories', async () => {
    const { getByRole, queryByLabelText } = render(BlockPalette, {
      props: { onadd: vi.fn() },
    });

    const contentToggle = getByRole('button', { name: /Content/ });
    expect(queryByLabelText('Add Hero block')).toBeNull();

    await fireEvent.click(contentToggle);
    expect(queryByLabelText('Add Hero block')).toBeTruthy();

    await fireEvent.click(contentToggle);
    expect(queryByLabelText('Add Hero block')).toBeNull();
  });

  it('does not render quick column buttons and shows Container under Layout', () => {
    const { queryByText, getByLabelText, queryByLabelText } = render(BlockPalette, {
      props: { onadd: vi.fn() },
    });

    expect(queryByText('Quick columns')).toBeNull();
    expect(getByLabelText('Add Container block')).toBeTruthy();
    expect(queryByLabelText('Add Columns block')).toBeNull();
  });

  it('translates block metadata into Spanish', async () => {
    setLocale('es');
    const { getByRole, getByLabelText, getByText } = render(BlockPalette, {
      props: { onadd: vi.fn() },
    });

    await fireEvent.click(getByRole('button', { name: /Contenido/ }));
    await fireEvent.click(getByRole('button', { name: /Medios/ }));

    expect(getByText('Características')).toBeTruthy();
    expect(getByText('Galería')).toBeTruthy();
    expect(getByLabelText('Añadir bloque Características')).toBeTruthy();
  });
});

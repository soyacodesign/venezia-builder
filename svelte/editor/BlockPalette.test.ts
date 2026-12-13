// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import BlockPalette from './BlockPalette.svelte';

describe('BlockPalette', () => {
  it('renders available blocks and triggers onadd when button clicked', async () => {
    const onadd = vi.fn();
    const { getByLabelText, getByText } = render(BlockPalette, {
      props: { onadd },
    });

    const heroTitle = getByText('Hero Block');
    expect(heroTitle.textContent).toBe('Hero Block');

    const btn = getByLabelText('Add Hero Block') as HTMLButtonElement;
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-label')).toBe('Add Hero Block');
    await fireEvent.click(btn);

    expect(onadd).toHaveBeenCalledWith('hero');
  });
});

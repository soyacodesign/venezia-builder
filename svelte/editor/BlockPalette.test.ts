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

    const heroTitle = getByText('Hero');
    expect(heroTitle.textContent).toBe('Hero');

    const buttons = document.querySelectorAll('button');
    expect(buttons.length).toBe(9);

    const btn = getByLabelText('Add Hero block') as HTMLButtonElement;
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-label')).toBe('Add Hero block');
    await fireEvent.click(btn);

    expect(onadd).toHaveBeenCalledWith('hero');
  });
});

// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Canvas from './Canvas.svelte';
import type { Block } from '../../core/types/block';

describe('svelte/editor/Canvas', () => {
  it('renders canvas with a block and displays the hero block content', () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-1',
        type: 'hero',
        content: { title: 'Welcome Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks });

    const title = screen.getByText('Welcome Hero');
    expect(title.textContent).toBe('Welcome Hero');

    const heroSection = document.getElementById('b-hero-1');
    expect(heroSection).not.toBeNull();
  });

  it('selects a block from its accessible button', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-2',
        type: 'hero',
        content: { title: 'Selectable Hero' },
        styles: {},
        advanced: {},
      },
    ];
    const onselect = vi.fn();

    render(Canvas, { blocks: testBlocks, onselect });

    const button = screen.getByRole('button', { name: 'Select Hero block' });
    await fireEvent.click(button);

    expect(onselect).toHaveBeenCalledWith('b-hero-2');
  });

  it('marks the selected block button as pressed', () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-3',
        type: 'hero',
        content: { title: 'Selected Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks, selectedId: 'b-hero-3' });

    const button = screen.getByRole('button', { name: 'Select Hero block' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('renders empty canvas placeholder when blocks array is empty', () => {
    render(Canvas, { blocks: [] });

    const emptyMsg = screen.getByText(/Start designing by adding blocks/i);
    expect(emptyMsg.textContent).toContain('Start designing by adding blocks');
  });
});

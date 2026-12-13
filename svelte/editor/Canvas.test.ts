// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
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

  it('renders empty canvas placeholder when blocks array is empty', () => {
    render(Canvas, { blocks: [] });

    const emptyMsg = screen.getByText(/Start designing by adding blocks/i);
    expect(emptyMsg.textContent).toContain('Start designing by adding blocks');
  });
});

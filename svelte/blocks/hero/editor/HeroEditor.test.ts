// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import HeroEditor from './HeroEditor.svelte';

describe('svelte/blocks/hero/editor/HeroEditor', () => {
  it('renders input fields with provided content values', () => {
    const content = {
      title: 'Hero Heading',
      subtitle: 'Hero Description',
      ctaText: 'Action',
      ctaUrl: '#action',
    };

    render(HeroEditor, { content, onchange: vi.fn() });

    const titleInput = screen.getByLabelText('Title') as HTMLInputElement;
    expect(titleInput.value).toBe('Hero Heading');

    const subtitleInput = screen.getByLabelText('Subtitle') as HTMLTextAreaElement;
    expect(subtitleInput.value).toBe('Hero Description');
  });

  it('triggers onchange callback when user types in an input', async () => {
    const onchange = vi.fn();
    const content = { title: 'Initial' };

    render(HeroEditor, { content, onchange });

    const titleInput = screen.getByLabelText('Title');
    await fireEvent.input(titleInput, { target: { value: 'Updated Title' } });

    expect(onchange).toHaveBeenCalledWith({
      title: 'Updated Title',
    });
  });
});

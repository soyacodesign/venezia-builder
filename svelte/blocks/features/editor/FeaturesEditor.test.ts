// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import FeaturesEditor from './FeaturesEditor.svelte';

describe('svelte/blocks/features/editor/FeaturesEditor', () => {
  const content = {
    title: 'Why Choose Us',
    subtitle: 'Best facilities',
    items: [{ id: '1', title: 'Feature 1', description: 'Desc 1', icon: 'star' }],
  };

  it('renders input fields and existing repeater items', () => {
    render(FeaturesEditor, { content, onchange: vi.fn() });

    const titleInput = screen.getByLabelText('Section Title') as HTMLInputElement;
    expect(titleInput.value).toBe('Why Choose Us');

    const descInput = screen.getByLabelText('Subtitle') as HTMLTextAreaElement;
    expect(descInput.value).toBe('Best facilities');

    expect(screen.getByDisplayValue('Feature 1')).toBeTruthy();
  });

  it('triggers onchange when title is modified', async () => {
    const onchange = vi.fn();
    render(FeaturesEditor, { content, onchange });

    const titleInput = screen.getByLabelText('Section Title');
    await fireEvent.input(titleInput, { target: { value: 'New Features Title' } });

    expect(onchange).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New Features Title',
      }),
    );
  });
});

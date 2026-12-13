// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import TypographyControl from './TypographyControl.svelte';
import { createDefaultSettings } from '../../core/page/defaultSettings';

describe('svelte/controls/TypographyControl', () => {
  const settings = createDefaultSettings();

  it('renders typography settings with desktop size and font select', () => {
    render(TypographyControl, {
      label: 'Title Typography',
      value: settings.typographyPresets.heading,
      settings,
      onchange: vi.fn(),
    });

    const sizeInput = screen.getByLabelText('Size') as HTMLInputElement;
    expect(sizeInput.value).toBe(settings.typographyPresets.heading.size.desktop);
  });

  it('triggers onchange when size input changes', async () => {
    const onchange = vi.fn();
    render(TypographyControl, {
      label: 'Body Typography',
      value: settings.typographyPresets.body,
      settings,
      onchange,
    });

    const sizeInput = screen.getByLabelText('Size');
    await fireEvent.input(sizeInput, { target: { value: '1.25rem' } });

    expect(onchange).toHaveBeenCalled();
  });
});

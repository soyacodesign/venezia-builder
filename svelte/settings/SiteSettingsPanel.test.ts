// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SiteSettingsPanel from './SiteSettingsPanel.svelte';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import type { GlobalSettings } from '../../core/types/global';

function lastSettings(onchange: ReturnType<typeof vi.fn>): GlobalSettings {
  const calls = onchange.mock.calls;
  return calls[calls.length - 1]?.[0] as GlobalSettings;
}

describe('svelte/settings/SiteSettingsPanel', () => {
  it('updates page background color, gradient and layout fields', async () => {
    const onchange = vi.fn();
    render(SiteSettingsPanel, {
      props: { settings: createDefaultSettings(), onchange },
    });

    const backgroundSelect = document.getElementById(
      'token-select-Page Background',
    ) as HTMLSelectElement;
    await fireEvent.change(backgroundSelect, { target: { value: 'secondary' } });
    expect(lastSettings(onchange).background).toEqual({
      color: { source: 'global', tokenId: 'secondary' },
    });

    const angleInput = document.getElementById('background-gradient-angle') as HTMLInputElement;
    await fireEvent.input(angleInput, { target: { value: '45' } });
    expect(lastSettings(onchange).background).toEqual({
      color: { source: 'global', tokenId: 'background' },
      gradient: {
        from: { source: 'global', tokenId: 'primary' },
        to: { source: 'global', tokenId: 'secondary' },
        angle: 45,
      },
    });

    const sectionGap = document.getElementById('layout-section-gap') as HTMLInputElement;
    await fireEvent.input(sectionGap, { target: { value: '3rem' } });
    expect(lastSettings(onchange).layout.sectionGap).toBe('3rem');

    const tablet = document.getElementById('layout-tablet-breakpoint') as HTMLInputElement;
    await fireEvent.input(tablet, { target: { value: '800' } });
    expect(lastSettings(onchange).layout.breakpoints).toEqual({ tablet: 800, mobile: 480 });

    const mobile = document.getElementById('layout-mobile-breakpoint') as HTMLInputElement;
    await fireEvent.input(mobile, { target: { value: '500' } });
    expect(lastSettings(onchange).layout.breakpoints).toEqual({ tablet: 768, mobile: 500 });
  });

  it('rejects invalid gradient angle values in the control and clears gradients', async () => {
    const settings = createDefaultSettings();
    settings.background = {
      color: { source: 'global', tokenId: 'background' },
      gradient: {
        from: { source: 'global', tokenId: 'primary' },
        to: { source: 'global', tokenId: 'secondary' },
        angle: 135,
      },
    };
    const onchange = vi.fn();
    const { getByRole } = render(SiteSettingsPanel, {
      props: { settings, onchange },
    });

    const angleInput = document.getElementById('background-gradient-angle') as HTMLInputElement;
    await fireEvent.input(angleInput, { target: { value: '400' } });
    expect(lastSettings(onchange).background?.gradient?.angle).toBe(360);

    await fireEvent.click(getByRole('button', { name: 'Remove gradient' }));
    expect(lastSettings(onchange).background).toEqual({
      color: { source: 'global', tokenId: 'background' },
    });
  });

  it('groups settings like Elementor and exposes save changes', async () => {
    const onsave = vi.fn();
    const { getByRole, getByText } = render(SiteSettingsPanel, {
      props: { settings: createDefaultSettings(), onchange: vi.fn(), onsave },
    });

    expect(getByText('System design')).toBeTruthy();
    expect(getByText('Theme style')).toBeTruthy();
    expect(getByText('Settings')).toBeTruthy();
    expect(getByText('Global colors')).toBeTruthy();
    expect(getByText('Global fonts')).toBeTruthy();
    expect(getByText('Buttons', { selector: 'summary' })).toBeTruthy();
    expect(getByText('Layout & Spacing')).toBeTruthy();

    await fireEvent.click(getByRole('button', { name: 'Save changes' }));
    expect(onsave).toHaveBeenCalledTimes(1);
  });

  it('edits the button typography preset from its own section', async () => {
    const onchange = vi.fn();
    render(SiteSettingsPanel, {
      props: { settings: createDefaultSettings(), onchange },
    });

    const buttonSize = document.getElementById('typo-size-Buttons') as HTMLInputElement;
    expect(buttonSize.value).toBe('1rem');
    await fireEvent.input(buttonSize, { target: { value: '1.125rem' } });
    expect(lastSettings(onchange).typographyPresets.button?.size.desktop).toBe('1.125rem');
  });

  it('edits global button colors from the Buttons section', async () => {
    const onchange = vi.fn();
    render(SiteSettingsPanel, {
      props: { settings: createDefaultSettings(), onchange },
    });

    const hex = document.getElementById('color-hex-Button text color') as HTMLInputElement;
    expect(hex.value).toBe('#ffffff');
    await fireEvent.input(hex, { target: { value: '#ffee00' } });
    expect(lastSettings(onchange).buttons?.color).toEqual({
      source: 'custom',
      value: '#ffee00',
    });

    const background = document.getElementById(
      'token-select-Button background',
    ) as HTMLSelectElement;
    await fireEvent.change(background, { target: { value: 'secondary' } });
    expect(lastSettings(onchange).buttons?.backgroundColor).toEqual({
      source: 'global',
      tokenId: 'secondary',
    });
  });

  it('edits button radius and padding fields and resets global button styles', async () => {
    const onchange = vi.fn();
    const settings: GlobalSettings = {
      ...createDefaultSettings(),
      buttons: {
        color: { source: 'custom', value: '#ffee00' },
        backgroundColor: { source: 'global', tokenId: 'secondary' },
        borderRadius: '4px',
      },
    };
    const { getByRole } = render(SiteSettingsPanel, { props: { settings, onchange } });

    const radius = document.getElementById('button-border-radius') as HTMLInputElement;
    expect(radius.value).toBe('4px');
    await fireEvent.input(radius, { target: { value: '12px' } });
    expect(lastSettings(onchange).buttons).toEqual({ ...settings.buttons, borderRadius: '12px' });

    const paddingY = document.getElementById('button-padding-y') as HTMLInputElement;
    await fireEvent.input(paddingY, { target: { value: '0.5rem' } });
    expect(lastSettings(onchange).buttons).toMatchObject({ paddingY: '0.5rem' });

    const paddingX = document.getElementById('button-padding-x') as HTMLInputElement;
    await fireEvent.input(paddingX, { target: { value: '1.25rem' } });
    expect(lastSettings(onchange).buttons).toMatchObject({ paddingX: '1.25rem' });
    await fireEvent.input(paddingX, { target: { value: '  ' } });
    expect(lastSettings(onchange).buttons?.paddingX).toBeUndefined();

    await fireEvent.click(getByRole('button', { name: 'Reset button styles' }));
    expect(lastSettings(onchange).buttons).toBeUndefined();
  });
});

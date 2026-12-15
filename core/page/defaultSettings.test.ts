// core/page/defaultSettings.test.ts
import { describe, it, expect } from 'vitest';
import { createDefaultSettings } from './defaultSettings';
import { createDefaultPage } from './defaultPage';
import { validatePage } from '../validators/validatePage';

describe('core/page/defaultSettings', () => {
  it('createDefaultSettings returns a valid GlobalSettings object', () => {
    const settings = createDefaultSettings();
    expect(settings.colors.length).toBeGreaterThan(0);
    expect(settings.fonts.length).toBeGreaterThan(0);
    expect(settings.layout.containerWidth).toBe(1200);
    expect(settings.background?.color).toEqual({ source: 'global', tokenId: 'background' });
  });

  it('validatePage succeeds when validating a default page initialized with default settings', () => {
    const settings = createDefaultSettings();
    const page = createDefaultPage(settings);
    const validated = validatePage(page);

    expect(validated.globalSettings).toEqual(settings);
    expect(validated.blocks).toEqual([]);
  });
});

// core/blocks/hero/schema.test.ts
import { describe, it, expect } from 'vitest';
import { heroSchema } from './schema';
import { getBlockSchema } from '../registry';
import { validatePage } from '../../validators/validatePage';
import { createDefaultPage } from '../../page/defaultPage';
import { createDefaultSettings } from '../../page/defaultSettings';

describe('core/blocks/hero/schema', () => {
  it('defines valid hero schema matching BlockSchema interface', () => {
    expect(heroSchema.type).toBe('hero');
    expect(heroSchema.category).toBe('layout');
    expect(heroSchema.properties.length).toBeGreaterThan(0);
    expect(heroSchema.defaults.title).toBeDefined();
    expect(heroSchema.defaults.ctaUrl).toBe('#get-started');
  });

  it('is registered in blockRegistry', () => {
    const registered = getBlockSchema('hero');
    expect(registered).toBe(heroSchema);
  });

  it('produces valid Block content that passes validatePage', () => {
    const settings = createDefaultSettings();
    const page = createDefaultPage(settings);
    page.blocks.push({
      id: 'b_hero_test',
      type: 'hero',
      content: { ...heroSchema.defaults },
      styles: {},
      advanced: {},
    });

    const validated = validatePage(page);
    expect(validated.blocks.length).toBe(1);
    expect(validated.blocks[0]?.type).toBe('hero');
  });
});

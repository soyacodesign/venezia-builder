// core/page/templates.test.ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validatePage } from '../validators/validatePage';
import { getBlockSchema } from '../blocks/registry';
import { renderPublishedPage } from '../../svelte/publish/renderPage';
import { getPageBlockCss } from '../../svelte/publish/blockCss';

function luminance(hex: string): number {
  const channels = hex
    .replace('#', '')
    .match(/\w\w/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));

  if (!channels || channels.length < 3) return 0;
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrastRatio(a: string, b: string): number {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function colorValue(colors: Array<{ id: string; value: string }>, id: string): string {
  return colors.find((color) => color.id === id)?.value ?? '#ffffff';
}

describe('templates/ niche templates', () => {
  const templates = [
    'traditional_gym.json',
    'crossfit_box.json',
    'martial_arts.json',
    'yoga_pilates.json',
  ];

  for (const templateName of templates) {
    it(`validates ${templateName} successfully against validatePage`, () => {
      const templatePath = path.resolve(process.cwd(), 'templates', templateName);
      expect(fs.existsSync(templatePath)).toBe(true);

      const rawJson = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));
      const validated = validatePage(rawJson);

      expect(validated).toBeDefined();
      expect(validated.blocks.length).toBeGreaterThan(0);
      expect(validated.globalSettings).toBeDefined();

      // Ensure all blocks belong to the registry
      for (const block of validated.blocks) {
        const schema = getBlockSchema(block.type);
        expect(schema).toBeDefined();
      }

      // Check heading hierarchy: exactly one h1
      const h1Blocks = validated.blocks.filter(
        (b) => b.type === 'hero' && (b.content as { headingLevel?: number })?.headingLevel === 1,
      );
      expect(h1Blocks.length).toBe(1);
    });

    it(`renders ${templateName} as static HTML + CSS without JavaScript`, () => {
      const templatePath = path.resolve(process.cwd(), 'templates', templateName);
      const rawJson = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));
      const validated = validatePage(rawJson);

      const result = renderPublishedPage(
        validated,
        validated.globalSettings,
        getPageBlockCss(validated),
      );

      expect(result.html.startsWith('<!doctype html>')).toBe(true);
      expect((result.html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
      expect(result.html).not.toContain('<script src=');
      expect(result.html).not.toMatch(/\son[a-z]+=/i);
      expect(result.css).toContain(':root');
    });

    it(`keeps ${templateName} CTA and link colors above 4.5:1`, () => {
      const templatePath = path.resolve(process.cwd(), 'templates', templateName);
      const rawJson = JSON.parse(fs.readFileSync(templatePath, 'utf-8'));
      const validated = validatePage(rawJson);
      const colors = validated.globalSettings.colors;
      const primary = colorValue(colors, 'primary');
      const secondary = colorValue(colors, 'secondary');
      const background = colorValue(colors, 'background');

      expect(contrastRatio('#ffffff', primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(primary, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(secondary, background)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

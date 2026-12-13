// core/page/templates.test.ts
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validatePage } from '../validators/validatePage';
import { getBlockSchema } from '../blocks/registry';
import { renderPublishedPage } from '../../svelte/publish/renderPage';
import { getPageBlockCss } from '../../svelte/publish/blockCss';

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
  }
});

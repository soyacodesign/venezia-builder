import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { blockRegistry } from '../../core/blocks/registry';
import { validatePage } from '../../core/validators/validatePage';
import { compilePublishedCss } from './pageCss';
import { renderPublishedPage } from './renderPage';

describe('svelte/publish/pageCss', () => {
  it('matches the CSS assembled by renderPublishedPage', () => {
    const page = createDefaultPage(createDefaultSettings());
    page.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
      styles: { color: { source: 'custom', value: '#111111' } },
    });
    const validated = validatePage(page);

    const css = compilePublishedCss(validated, validated.globalSettings);

    expect(css).toBe(renderPublishedPage(validated, validated.globalSettings).css);
    expect(css).toContain(':root');
    expect(css).toContain('.sb-hero_1');
  });

  it('prunes unused global color/font tokens while keeping referenced and internal ones', () => {
    const settings = createDefaultSettings();
    settings.colors.push({ id: 'unused_brand', name: 'Unused brand', value: '#abcdef' });
    settings.fonts.push({
      id: 'unused_font',
      name: 'Unused font',
      family: 'Lato',
      fallback: 'sans-serif',
      weights: [400],
    });
    const page = createDefaultPage(settings);
    page.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
      styles: { color: { source: 'global', tokenId: 'unused_brand' } },
    });
    const validated = validatePage(page);

    const css = compilePublishedCss(validated, validated.globalSettings);

    expect(css).toContain('--sb-c-unused_brand');
    expect(css).not.toContain('--sb-f-unused_font');
    expect(css).toContain('--sb-c-primary');
    expect(css).toContain('--sb-c-background');
    expect(css).toContain('--sb-f-heading');

    const prunedSettings = createDefaultSettings();
    prunedSettings.colors.push({ id: 'unused_brand', name: 'Unused brand', value: '#abcdef' });
    prunedSettings.fonts.push({
      id: 'unused_font',
      name: 'Unused font',
      family: 'Lato',
      fallback: 'sans-serif',
      weights: [400],
    });
    const plainPage = createDefaultPage(prunedSettings);
    plainPage.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
    });
    const validatedPlain = validatePage(plainPage);
    const prunedCss = compilePublishedCss(validatedPlain, validatedPlain.globalSettings);
    expect(prunedCss).not.toContain('--sb-c-unused_brand');
    expect(prunedCss).not.toContain('--sb-f-unused_font');
  });

  it('includes compiled container layout rules in published CSS', () => {
    const page = createDefaultPage(createDefaultSettings());
    page.blocks.push(
      {
        id: 'hero_1',
        type: 'hero',
        content: structuredClone(blockRegistry.hero!.defaults),
      },
      {
        id: 'container_1',
        type: 'container',
        content: {
          direction: 'row',
          contentWidth: 'full',
          width: '100%',
          gapRow: '0px',
          gapColumn: '0px',
          justifyContent: 'center',
        },
        children: [],
      },
    );
    const validated = validatePage(page);

    const css = compilePublishedCss(validated, validated.globalSettings);

    expect(css).toContain('.sb-container_1 > .sb-container-inner');
    expect(css).toContain('flex-direction: row;');
    expect(css).toContain('gap: 0px 0px;');
    expect(css).toContain('justify-content: center;');
    expect(css).toContain('max-width: none;');
  });

  it('includes safe custom CSS rules and preserves color tokens they reference', () => {
    const settings = createDefaultSettings();
    settings.colors.push({ id: 'custom-accent', name: 'Custom accent', value: '#00aaff' });
    settings.colors.push({ id: 'unused-token', name: 'Unused', value: '#123456' });
    const page = createDefaultPage(settings);
    page.blocks.push({
      id: 'hero_custom',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
      customCss: 'color: var(--sb-c-custom-accent); letter-spacing: 0.05em; padding-top: 1rem;',
    });
    const validated = validatePage(page);

    const css = compilePublishedCss(validated, validated.globalSettings);

    expect(css).toBe(renderPublishedPage(validated, validated.globalSettings).css);
    expect(css).toContain(
      '.sb-hero_custom {\n  color: var(--sb-c-custom-accent);\n  letter-spacing: 0.05em;\n  padding-top: 1rem;\n}',
    );
    expect(css).toContain('--sb-c-custom-accent');
    expect(css).not.toContain('--sb-c-unused-token');
  });
});

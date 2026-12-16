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
});

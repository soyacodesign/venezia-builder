import { describe, it, expect } from 'vitest';
import { blockCssByType, getBlockCss, getPageBlockCss } from './blockCss';
import type { ValidatedPage } from '../../core/types/page';

describe('svelte/publish/blockCss', () => {
  it('returns shared CSS plus only the requested block CSS', () => {
    const css = getBlockCss(['hero']);

    expect(css).toContain('.sb-hero');
    expect(css).toContain('.sb-type-h1');
    expect(css).toContain('.sb-faq-container');
    expect(css).not.toContain('.sb-faq-item');
  });

  it('deduplicates repeated block types', () => {
    expect(getBlockCss(['hero', 'hero', 'faq'])).toBe(getBlockCss(['hero', 'faq']));
  });

  it('ignores unknown block types', () => {
    expect(getBlockCss(['unknown', 'hero'])).toBe(getBlockCss(['hero']));
  });

  it('has non-empty CSS for every registered block type', () => {
    for (const [type, css] of Object.entries(blockCssByType)) {
      expect(css.trim().length, `${type} has no CSS`).toBeGreaterThan(0);
    }
  });

  it('includes the no-JS navbar mobile toggle CSS', () => {
    const css = getBlockCss(['navbar']);
    expect(css).toContain('.sb-navbar-toggle-input:checked ~ .sb-navbar-nav');
    expect(css).toContain('@media (max-width: 768px)');
  });

  it('collects CSS from the blocks of a validated page', () => {
    const page = {
      blocks: [{ type: 'hero' }, { type: 'hero' }, { type: 'faq' }],
    } as unknown as Pick<ValidatedPage, 'blocks'>;

    expect(getPageBlockCss(page)).toBe(getBlockCss(['hero', 'faq']));
  });
});

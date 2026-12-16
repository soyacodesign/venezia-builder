import { describe, it, expect } from 'vitest';
import { compileContainerLayoutCss } from './containerLayout';
import { InvalidIdentifierError } from './css';
import type { GlobalSettings } from '../types';

const settings: GlobalSettings = {
  colors: [{ id: 'primary', name: 'Primary', value: '#2563eb' }],
  fonts: [{ id: 'body', name: 'Body', family: 'Inter', fallback: 'sans-serif', weights: [400] }],
  typographyPresets: {
    heading: {
      font: { source: 'global', tokenId: 'body' },
      size: { desktop: '2rem' },
      weight: 700,
      lineHeight: '1.2',
      letterSpacing: '0',
    },
    body: {
      font: { source: 'global', tokenId: 'body' },
      size: { desktop: '1rem' },
      weight: 400,
      lineHeight: '1.5',
      letterSpacing: '0',
    },
    accent: {
      font: { source: 'global', tokenId: 'body' },
      size: { desktop: '1rem' },
      weight: 600,
      lineHeight: '1.4',
      letterSpacing: '0',
    },
  },
  layout: {
    containerWidth: 1200,
    sectionGap: '2rem',
    breakpoints: { tablet: 768, mobile: 480 },
  },
  borderRadius: '4px',
};

describe('core/compiler/containerLayout', () => {
  it('compiles defaults for a container without layout content', () => {
    const css = compileContainerLayoutCss('container_1', {}, settings);

    expect(css).toContain('.sb-container_1 {');
    expect(css).toContain('width: 100%;');
    expect(css).toContain('.sb-container_1 > .sb-container-inner {');
    expect(css).toContain('flex-direction: column;');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).not.toContain('@media (max-width: 768px)');
  });

  it('compiles tablet and mobile layout overrides in cascade', () => {
    const css = compileContainerLayoutCss(
      'container_responsive',
      {
        direction: 'row',
        width: '50%',
        wrap: 'nowrap',
        responsive: {
          tablet: { width: '80%', direction: 'column', justifyContent: 'center' },
          mobile: { width: '100%', wrap: 'wrap', gapRow: '12px' },
        },
      },
      settings,
    );

    expect(css).toMatch(
      /@media \(max-width: 768px\)[\s\S]*width: 80%;[\s\S]*flex-direction: column;[\s\S]*justify-content: center;/,
    );
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*width: 100%;[\s\S]*flex-wrap: wrap;/);
    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*row-gap: 12px;/);
  });

  it('lets an explicit mobile override beat the automatic mobile collapse', () => {
    const css = compileContainerLayoutCss(
      'container_mobile_override',
      {
        direction: 'row',
        width: '50%',
        wrap: 'nowrap',
        responsive: { mobile: { width: '90%', wrap: 'wrap' } },
      },
      settings,
    );

    expect(css).toMatch(/@media \(max-width: 480px\)[\s\S]*width: 90%;/);
    expect(css).not.toMatch(/@media \(max-width: 480px\)[\s\S]*width: 100%;/);
  });

  it('compiles Elementor-style flex layout options and gaps', () => {
    const css = compileContainerLayoutCss(
      'container_row',
      {
        direction: 'row',
        contentWidth: 'full',
        width: '50%',
        minHeight: '320px',
        justifyContent: 'space-between',
        alignItems: 'center',
        alignContent: 'flex-end',
        gapRow: '1rem',
        gapColumn: '24px',
        wrap: 'wrap',
      },
      settings,
    );

    expect(css).toContain('width: 50%;');
    expect(css).toContain('min-height: 320px;');
    expect(css).toContain('flex-direction: row;');
    expect(css).toContain('flex-wrap: wrap;');
    expect(css).toContain('justify-content: space-between;');
    expect(css).toContain('align-items: center;');
    expect(css).toContain('align-content: flex-end;');
    expect(css).toContain('gap: 1rem 24px;');
    expect(css).toContain('max-width: none;');
    expect(css).toContain('margin: 0;');
  });

  it('supports single-axis gaps and custom editor selectors', () => {
    const css = compileContainerLayoutCss(
      'col_1',
      { direction: 'column-reverse', gapRow: '12px' },
      settings,
      {
        root: '.builder-block[data-block-id="col_1"]',
        inner: '.sb-col_1 > .sb-container-inner',
      },
    );

    expect(css).toContain('.builder-block[data-block-id="col_1"] {');
    expect(css).toContain('flex-direction: column-reverse;');
    expect(css).toContain('row-gap: 12px;');
    expect(css).not.toContain('column-gap:');
    expect(css).toContain('.sb-col_1 > .sb-container-inner');
  });

  it('rejects malicious identifiers and ignores invalid layout values', () => {
    expect(() => compileContainerLayoutCss('bad; selector {', {}, settings)).toThrow(
      InvalidIdentifierError,
    );

    const css = compileContainerLayoutCss(
      'safe_1',
      {
        direction: 'sideways',
        width: 'calc(100% - 1px)',
        gapColumn: 'url(x)',
        wrap: 'reverse',
      },
      settings,
    );
    expect(css).toContain('flex-direction: column;');
    expect(css).toContain('width: 100%;');
    expect(css).not.toContain('calc(');
    expect(css).not.toContain('url(');
    expect(css).not.toContain('reverse;');
  });
});

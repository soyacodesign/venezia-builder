// core/theme/siteTheme.test.ts
import { describe, expect, it } from 'vitest';
import { createDefaultSettings } from '../page/defaultSettings';
import {
  SiteThemeError,
  applySiteTheme,
  compileSiteThemeCss,
  parseSiteTheme,
  type SiteTheme,
} from './siteTheme';

const themeInput = {
  version: 1,
  id: 'acme',
  name: 'Acme theme',
  colors: { primary: '#e11d48', surface: '#f8fafc' },
  fonts: {
    heading: { family: 'Archivo Black', fallback: 'sans-serif', weights: [700] },
  },
  semantic: {
    bg: { source: 'global', tokenId: 'background' },
    accent: { source: 'custom', value: '#be123c' },
  },
  borderRadius: '0.5rem',
  background: { color: { source: 'global', tokenId: 'background' } },
  buttons: {
    color: { source: 'custom', value: '#ffffff' },
    backgroundColor: { source: 'global', tokenId: 'primary' },
    borderRadius: '0.25rem',
  },
  dark: {
    mode: 'media',
    colors: { background: '#0b1120', text: '#f8fafc', primary: '#fb7185' },
    semantic: { bg: { source: 'global', tokenId: 'background' } },
  },
  css: '.sb-hero { letter-spacing: 0.01em; }',
};

describe('core site theme contract', () => {
  it('parses a valid versioned theme and rejects invalid input fail-closed', () => {
    const theme = parseSiteTheme(themeInput);
    expect(theme.id).toBe('acme');
    expect(theme.colors?.['primary']).toBe('#e11d48');
    expect(theme.dark?.mode).toBe('media');

    expect(() => parseSiteTheme({ ...themeInput, version: 2 })).toThrow(SiteThemeError);
    expect(() => parseSiteTheme({ ...themeInput, id: 'Bad ID' })).toThrowError(SiteThemeError);
    expect(() => parseSiteTheme({ ...themeInput, extra: true })).toThrowError(SiteThemeError);
    expect(() =>
      parseSiteTheme({ ...themeInput, colors: { primary: 'javascript:alert(1)' } }),
    ).toThrowError(SiteThemeError);
    expect(() =>
      parseSiteTheme({ ...themeInput, colors: { primary: 'var(--sb-c-background)' } }),
    ).toThrowError(SiteThemeError);
    expect(() =>
      parseSiteTheme({ ...themeInput, semantic: { nope: { source: 'custom', value: '#fff' } } }),
    ).toThrowError(SiteThemeError);
    expect(() => parseSiteTheme({ ...themeInput, dark: { mode: 'class' } })).toThrowError(
      SiteThemeError,
    );
    expect(() => parseSiteTheme({ ...themeInput, css: 123 })).toThrowError(SiteThemeError);
  });

  it('applies the theme over page settings without mutating the page settings', () => {
    const theme = parseSiteTheme(themeInput);
    const settings = createDefaultSettings();
    const before = structuredClone(settings);
    const merged = applySiteTheme(settings, theme);

    expect(merged.colors.find((color) => color.id === 'primary')?.value).toBe('#e11d48');
    expect(merged.colors.find((color) => color.id === 'surface')?.value).toBe('#f8fafc');
    expect(merged.colors.find((color) => color.id === 'text')?.value).toBe('#0f172a');
    expect(merged.fonts.find((font) => font.id === 'heading')?.family).toBe('Archivo Black');
    expect(merged.fonts.find((font) => font.id === 'heading')?.weights).toEqual([700]);
    expect(merged.borderRadius).toBe('0.5rem');
    expect(merged.buttons?.backgroundColor).toEqual({ source: 'global', tokenId: 'primary' });
    expect(settings).toEqual(before);
  });

  it('compiles semantic tokens, dark mode and pack CSS', () => {
    const theme = parseSiteTheme(themeInput);
    const settings = applySiteTheme(createDefaultSettings(), theme);
    const css = compileSiteThemeCss(settings, theme);

    expect(css).toContain('--sb-color-bg: var(--sb-c-background);');
    expect(css).toContain('--sb-color-accent: #be123c;');
    expect(css).toContain('--sb-color-text: var(--sb-c-text, #0f172a);');
    expect(css).toContain('color-scheme: light dark;');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('--sb-c-background: #0b1120;');
    expect(css).toContain('--sb-color-bg: var(--sb-c-background);');
    expect(css).toContain('.sb-hero { letter-spacing: 0.01em; }');
  });

  it('supports attribute-based dark mode', () => {
    const theme = parseSiteTheme({
      version: 1,
      id: 'acme-attr',
      dark: {
        mode: 'attribute',
        colors: { background: '#0b1120' },
      },
    });
    const settings = applySiteTheme(createDefaultSettings(), theme);
    const css = compileSiteThemeCss(settings, theme);
    expect(css).toContain('color-scheme: light;');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain('color-scheme: dark;');
    expect(css).not.toContain('prefers-color-scheme');
  });

  it('scopes root, dark mode and pack CSS to a canvas selector', () => {
    const theme = parseSiteTheme(themeInput);
    const settings = applySiteTheme(createDefaultSettings(), theme);
    const css = compileSiteThemeCss(settings, theme, { scopeSelector: '.canvas-container' });

    expect(css.startsWith('.canvas-container {\n')).toBe(true);
    expect(css).toContain('--sb-color-accent: #be123c;');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('  .canvas-container {');
    expect(css).toContain('@scope (.canvas-container) {');
    expect(css).toContain('.sb-hero { letter-spacing: 0.01em; }');
    expect(css).not.toContain(':root {');
    expect(css).not.toContain(':root[');
  });

  it('scopes attribute dark mode for both html and canvas attributes', () => {
    const theme = parseSiteTheme({
      version: 1,
      id: 'acme-attr',
      dark: {
        mode: 'attribute',
        colors: { background: '#0b1120' },
        semantic: { bg: { source: 'global', tokenId: 'background' } },
      },
    });
    const settings = applySiteTheme(createDefaultSettings(), theme);

    const scoped = compileSiteThemeCss(settings, theme, { scopeSelector: '.canvas-container' });
    expect(scoped).toContain(
      '.canvas-container[data-theme="dark"], :root[data-theme="dark"] .canvas-container {',
    );
    expect(scoped).toContain('--sb-c-background: #0b1120;');
    expect(scoped).toContain('--sb-color-bg: var(--sb-c-background);');

    const published = compileSiteThemeCss(settings, theme);
    expect(published).toContain(':root[data-theme="dark"] {');
    expect(published).not.toContain('.canvas-container');
  });

  it('fails closed on unknown color token references', () => {
    const theme: SiteTheme = {
      version: 1,
      id: 'broken',
      semantic: { accent: { source: 'global', tokenId: 'missing' } },
    };
    expect(() => compileSiteThemeCss(createDefaultSettings(), theme)).toThrow(SiteThemeError);

    const backgroundTheme: SiteTheme = {
      version: 1,
      id: 'broken-bg',
      background: { color: { source: 'global', tokenId: 'missing' } },
    };
    expect(() => compileSiteThemeCss(createDefaultSettings(), backgroundTheme)).toThrow(
      SiteThemeError,
    );
  });
});

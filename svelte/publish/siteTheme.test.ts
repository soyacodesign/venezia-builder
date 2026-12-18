// svelte/publish/siteTheme.test.ts
import { describe, expect, it } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { parseSiteTheme } from '../../core/theme/siteTheme';
import { validatePage } from '../../core/validators/validatePage';
import { renderPublishedPage } from './renderPage';
import { compilePublishedCss } from './pageCss';
import { EditorStore } from '../stores/editorStore.svelte';

const theme = parseSiteTheme({
  version: 1,
  id: 'acme',
  colors: { primary: '#e11d48', surface: '#f8fafc' },
  semantic: { accent: { source: 'global', tokenId: 'primary' } },
  dark: {
    mode: 'media',
    colors: { background: '#0b1120', text: '#f8fafc' },
  },
  css: '.sb-hero-title { letter-spacing: 0.01em; }',
});

function themedPage() {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks.push({
    id: 'hero_1',
    type: 'hero',
    content: {
      title: 'Themed hero',
      headingLevel: 1,
      subtitle: 'Sub',
      ctaText: 'Go',
      ctaUrl: '#go',
    },
    styles: {
      color: { source: 'global', tokenId: 'primary' },
    },
  });
  return validatePage(page);
}

describe('site theme integration in publish and editor', () => {
  it('compiles theme CSS in published output and keeps block overrides after it', () => {
    const validated = themedPage();
    const result = renderPublishedPage(validated, validated.globalSettings, undefined, theme);
    expect(result.css).toContain('--sb-c-primary: #e11d48;');
    expect(result.css).toContain('--sb-color-accent: var(--sb-c-primary);');
    expect(result.css).toContain('--sb-c-surface: #f8fafc;');
    expect(result.css).toContain('@media (prefers-color-scheme: dark)');
    expect(result.css).toContain('--sb-c-background: #0b1120;');
    expect(result.css).toContain('.sb-hero-title { letter-spacing: 0.01em; }');
    expect(result.css.indexOf('.sb-hero-title { letter-spacing')).toBeLessThan(
      result.css.indexOf('.sb-hero_1'),
    );
    expect(result.css).toBe(
      compilePublishedCss(validated, validated.globalSettings, undefined, theme),
    );
  });

  it('keeps output identical when no site theme is supplied', () => {
    const validated = themedPage();
    const withoutTheme = renderPublishedPage(validated, validated.globalSettings);
    expect(withoutTheme.css).not.toContain('--sb-color-');
    expect(withoutTheme.css).not.toContain('prefers-color-scheme: dark');
  });

  it('applies the site theme in EditorStore preview without mutating the page settings', () => {
    const store = new EditorStore();
    store.setSiteTheme(theme);
    expect(store.previewCss).toContain('.canvas-container {');
    expect(store.previewCss).toContain('--sb-c-primary: #e11d48;');
    expect(store.previewCss).toContain('--sb-color-bg:');
    expect(store.previewCss).toContain('@media (prefers-color-scheme: dark)');
    expect(store.previewCss).toContain('@scope (.canvas-container)');
    expect(store.previewCss).not.toContain(':root {');
    expect(store.currentPage.globalSettings.colors.find((c) => c.id === 'primary')?.value).toBe(
      '#2563eb',
    );

    store.setSiteTheme(null);
    expect(store.previewCss).not.toContain('--sb-color-');
  });
});

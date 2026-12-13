import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validatePage } from '../../core/validators/validatePage';
import { renderPublishedPage } from '../../svelte/publish/renderPage';
import { getPageBlockCss } from '../../svelte/publish/blockCss';

describe('scripts/publish/fixture.test.ts (Publish Contract)', () => {
  const rootDir = process.cwd();
  const fixturePath = path.resolve(rootDir, 'scripts/publish/fixtures/gate-page.json');

  it('gate-page.json passes validatePage without errors', () => {
    expect(fs.existsSync(fixturePath)).toBe(true);
    const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));
    expect(() => validatePage(raw)).not.toThrow();
  });

  it('renderPublishedPage generates .sb-<id> override, block CSS, instance classes and no comments', () => {
    const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));
    const page = validatePage(raw);

    const result = renderPublishedPage(page, page.globalSettings, getPageBlockCss(page));

    // Verificación de CSS
    expect(result.css).toContain('.sb-hero-1 {');
    expect(result.css).toContain('.sb-hero');
    expect(result.css).toContain('.sb-features');
    expect(result.css).toContain(':root');

    // Verificación de HTML
    expect(result.html).toContain('class="sb-hero sb-hero-1"');
    expect(result.html).toContain('class="sb-features sb-feat-1"');
    expect(result.html).toContain('<link rel="stylesheet" href="styles.css" />');
    expect(result.html).not.toContain('<style');
    expect(result.html).not.toContain('<!--[');
    expect(result.html).not.toContain('<!--]');
  });

  it('emite description, OG, canonical y lenguaje', () => {
    const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));
    const page = validatePage(raw);
    page.seo.description = 'Descripción publicada';
    page.seo.language = 'es';
    page.seo.canonical = 'https://example.com/pagina';

    const result = renderPublishedPage(page, page.globalSettings, getPageBlockCss(page));

    expect(result.html).toContain('<html lang="es">');
    expect(result.html).toContain('<meta name="description" content="Descripción publicada" />');
    expect(result.html).toContain('<meta property="og:title"');
    expect(result.html).toContain('<link rel="canonical" href="https://example.com/pagina" />');
  });

  it('escapa el título y aplica anchorId al bloque publicado', () => {
    const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));
    raw.blocks[0].advanced = { anchorId: 'hero-anchor' };
    const page = validatePage(raw);
    page.seo.title = 'A & B <C>';

    const result = renderPublishedPage(page, page.globalSettings, getPageBlockCss(page));

    expect(result.html).toContain('<title>A &amp; B &lt;C&gt;</title>');
    expect(result.html).toContain('<div id="hero-anchor">');
  });
});

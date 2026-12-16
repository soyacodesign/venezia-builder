// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { blockRegistry } from '../../core/blocks/registry';
import { buildPreviewDocument, renderPreviewDocument } from './previewDocument';

function pageWithHero() {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks.push({
    id: 'hero_1',
    type: 'hero',
    content: { ...structuredClone(blockRegistry.hero!.defaults), title: 'Preview Hero' },
    styles: {},
    advanced: { anchorId: 'hero-anchor' },
  });
  return page;
}

describe('svelte/preview/previewDocument', () => {
  it('builds a self-contained document with escaped metadata and inline CSS', () => {
    const page = createDefaultPage(createDefaultSettings());
    page.seo.title = 'A <tag> & "quotes"';
    page.seo.language = 'es';

    const html = buildPreviewDocument(
      page,
      '<p>Body</p>',
      'body{color:red}</style><script>alert(1)</script>',
    );

    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<title>A &lt;tag&gt; &amp; &quot;quotes&quot;</title>');
    expect(html).toContain('<body><main><p>Body</p></main></body>');
    expect(html).toContain('<style>body{color:red}<\\/style><script>alert(1)</script></style>');
    expect(html).not.toContain('</style><script>');
  });

  it('renders the same block markup, anchor wrapper and CSS as the published page', () => {
    const page = pageWithHero();

    const html = renderPreviewDocument(page);

    expect(html).toContain('<main>');
    expect(html).toContain('id="hero-anchor"');
    expect(html).toContain('sb-hero');
    expect(html).toContain('Preview Hero');
    expect(html).toContain('<style>');
    expect(html).toContain(':root');
    expect(html).toContain('--sb-container-width');
    expect(html).not.toContain('<script');
  });
});

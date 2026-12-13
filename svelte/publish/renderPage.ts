import { render } from 'svelte/server';
import type { ValidatedPage } from '../../core/types/page';
import type { GlobalSettings } from '../../core/types/global';
import { compileGlobalCss, compileBlockCss } from '../../core/compiler/css';
import { getBlockRenderer } from '../blocks/registry';

export interface RenderResult {
  html: string;
  css: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPublishedPage(
  page: ValidatedPage,
  settings: GlobalSettings,
  blockCss: string,
): RenderResult {
  const globalCss = compileGlobalCss(settings);

  let compiledBlocksCss = '';
  let blocksHtml = '';

  for (const block of page.blocks) {
    if (block.styles) {
      const blockCssRule = compileBlockCss(
        block.id,
        block.styles,
        settings.layout.breakpoints,
        settings,
      );
      if (blockCssRule.trim()) {
        compiledBlocksCss += '\n' + blockCssRule;
      }
    }

    const Renderer = getBlockRenderer(block.type);
    if (Renderer) {
      const rendered = render(Renderer, {
        props: {
          id: block.id,
          content: block.content,
          styles: block.styles,
          advanced: block.advanced,
        },
      });

      // Eliminar delimitadores de comentarios de hidratación Svelte (solo patrones exactos)
      const cleanBody = rendered.body
        .replace(/<!--\[-?\d*-->/g, '')
        .replace(/<!--\[-->/g, '')
        .replace(/<!--\]-->/g, '')
        .replace(/<!---->/g, '');
      const anchorId = block.advanced?.anchorId;
      blocksHtml +=
        '\n' + (anchorId ? `<div id="${escapeHtml(anchorId)}">${cleanBody}</div>` : cleanBody);
    }
  }

  // Orden: :root global -> CSS plano de bloques -> overrides compilados de StyleProps (.sb-<id>)
  const totalCss = [globalCss, blockCss.trim(), compiledBlocksCss.trim()]
    .filter((part) => part.length > 0)
    .join('\n\n');

  // Generar marcado JSON-LD si existe
  let jsonLdScript = '';
  if (page.seo && page.seo.jsonLd && page.seo.jsonLd.length > 0) {
    const jsonString = JSON.stringify(page.seo.jsonLd).replace(/</g, '\\u003c');
    jsonLdScript = `\n  <script type="application/ld+json">${jsonString}</script>`;
  }

  const rawHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(page.seo.title || 'Published Page')}</title>
  <link rel="stylesheet" href="styles.css" />${jsonLdScript}
</head>
<body>
  <main>
${blocksHtml}
  </main>
</body>
</html>`;

  const html = rawHtml.replace(/>\s+</g, '><').trim();

  return {
    html,
    css: totalCss,
  };
}

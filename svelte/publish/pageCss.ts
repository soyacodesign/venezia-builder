// svelte/publish/pageCss.ts
//
// Shared CSS assembly for the publish flow and the editor iframe preview.
import type { ValidatedPage } from '../../core/types/page';
import type { GlobalSettings } from '../../core/types/global';
import {
  collectUsedGlobalTokenIds,
  compileGlobalCss,
  compileBlockCss,
  compileVisibilityCss,
} from '../../core/compiler/css';
import { compileContainerLayoutCss } from '../../core/compiler/containerLayout';
import { flattenBlocks } from '../../core/page/flattenBlocks.js';
import { applySiteTheme, compileSiteThemeCss, type SiteTheme } from '../../core/theme/siteTheme';
import { getPageBlockCss } from './blockCss';

export function compilePublishedCss(
  page: Pick<ValidatedPage, 'blocks'>,
  settings: GlobalSettings,
  blockCss: string = getPageBlockCss(page),
  siteTheme: SiteTheme | null = null,
): string {
  const effectiveSettings = siteTheme ? applySiteTheme(settings, siteTheme) : settings;
  const themeCss = siteTheme ? compileSiteThemeCss(effectiveSettings, siteTheme) : '';
  const visibilityCss = compileVisibilityCss(effectiveSettings);

  let compiledBlocksCss = '';
  let containerLayoutCss = '';
  for (const block of flattenBlocks(page.blocks)) {
    if (block.type === 'container') {
      containerLayoutCss +=
        '\n\n' + compileContainerLayoutCss(block.id, block.content, effectiveSettings);
    }
    if (block.styles || block.customCss) {
      const blockCssRule = compileBlockCss(
        block.id,
        block.styles ?? {},
        effectiveSettings.layout.breakpoints,
        effectiveSettings,
        block.responsive,
        block.customCss,
      );
      if (blockCssRule.trim()) {
        compiledBlocksCss += '\n' + blockCssRule;
      }
    }
  }

  const usedTokens = collectUsedGlobalTokenIds(
    [themeCss, visibilityCss, blockCss, compiledBlocksCss, containerLayoutCss].join('\n'),
  );
  const globalCss = compileGlobalCss(effectiveSettings, {
    usedColorIds: usedTokens.colorIds,
    usedFontIds: usedTokens.fontIds,
  });

  // Orden: :root global -> CSS de tema/pack -> visibilidad -> CSS plano de bloques -> overrides compilados de StyleProps (.sb-<id>) -> layout de Container
  return [
    globalCss,
    themeCss.trim(),
    visibilityCss,
    blockCss.trim(),
    compiledBlocksCss.trim(),
    containerLayoutCss.trim(),
  ]
    .filter((part) => part.length > 0)
    .join('\n\n');
}

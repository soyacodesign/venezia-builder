// core/compiler/containerLayout.ts
import type { GlobalSettings } from '../types/global.js';
import { isCssIdentifier } from '../security/cssValues.js';
import { resolveContainerLayout } from '../blocks/container/layout.js';
import { InvalidIdentifierError } from './css.js';

export interface ContainerLayoutSelectors {
  root?: string;
  inner?: string;
}

export function compileContainerLayoutCss(
  id: string,
  content: Record<string, unknown>,
  settings: GlobalSettings,
  selectors: ContainerLayoutSelectors = {},
): string {
  if (!isCssIdentifier(id)) {
    throw new InvalidIdentifierError(id);
  }

  const layout = resolveContainerLayout(content);
  const root = selectors.root ?? `.sb-${id}`;
  const inner = selectors.inner ?? `.sb-${id} > .sb-container-inner`;

  const rootDecls: string[] = [`width: ${layout.width};`];
  if (layout.minHeight) rootDecls.push(`min-height: ${layout.minHeight};`);

  const innerDecls: string[] = [`flex-direction: ${layout.direction};`];
  if (layout.wrap) innerDecls.push(`flex-wrap: ${layout.wrap};`);
  if (layout.justifyContent) innerDecls.push(`justify-content: ${layout.justifyContent};`);
  if (layout.alignItems) innerDecls.push(`align-items: ${layout.alignItems};`);
  if (layout.alignContent) innerDecls.push(`align-content: ${layout.alignContent};`);
  if (layout.gapRow && layout.gapColumn) {
    innerDecls.push(`gap: ${layout.gapRow} ${layout.gapColumn};`);
  } else {
    if (layout.gapRow) innerDecls.push(`row-gap: ${layout.gapRow};`);
    if (layout.gapColumn) innerDecls.push(`column-gap: ${layout.gapColumn};`);
  }
  if (layout.contentWidth === 'full') {
    innerDecls.push('max-width: none;', 'margin: 0;');
  }

  const parts = [
    `${root} {\n${rootDecls.map((decl) => `  ${decl}`).join('\n')}\n}`,
    `${inner} {\n${innerDecls.map((decl) => `  ${decl}`).join('\n')}\n}`,
  ];

  const mobile = settings.layout.breakpoints.mobile;
  if (Number.isFinite(mobile) && mobile > 0) {
    // Elementor also collapses flex containers to full width and enables wrapping on mobile.
    parts.push(
      `@media (max-width: ${mobile}px) {\n  ${root} {\n    width: 100%;\n  }\n  ${inner} {\n    flex-wrap: wrap;\n  }\n}`,
    );
  }

  return parts.join('\n\n');
}

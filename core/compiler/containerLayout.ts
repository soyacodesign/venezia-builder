// core/compiler/containerLayout.ts
import type { GlobalSettings } from '../types/global.js';
import { isCssIdentifier } from '../security/cssValues.js';
import {
  resolveContainerLayout,
  resolveMobileCollapsedLayout,
  type ResolvedContainerLayout,
} from '../blocks/container/layout.js';
import { InvalidIdentifierError } from './css.js';

export interface ContainerLayoutSelectors {
  root?: string;
  inner?: string;
}

function rootDeclarations(
  layout: ResolvedContainerLayout,
  previous?: ResolvedContainerLayout,
  forceWidth = false,
): string[] {
  const decls: string[] = [];
  if (!previous || forceWidth || layout.width !== previous.width) {
    decls.push(`width: ${layout.width};`);
  }
  if (layout.minHeight && (!previous || layout.minHeight !== previous.minHeight)) {
    decls.push(`min-height: ${layout.minHeight};`);
  }
  return decls;
}

function innerDeclarations(
  layout: ResolvedContainerLayout,
  previous?: ResolvedContainerLayout,
  forceWrap = false,
): string[] {
  const decls: string[] = [];

  if (!previous) {
    decls.push(`flex-direction: ${layout.direction};`);
    if (layout.wrap) decls.push(`flex-wrap: ${layout.wrap};`);
    if (layout.justifyContent) decls.push(`justify-content: ${layout.justifyContent};`);
    if (layout.alignItems) decls.push(`align-items: ${layout.alignItems};`);
    if (layout.alignContent) decls.push(`align-content: ${layout.alignContent};`);
    if (layout.gapRow && layout.gapColumn) {
      decls.push(`gap: ${layout.gapRow} ${layout.gapColumn};`);
    } else {
      if (layout.gapRow) decls.push(`row-gap: ${layout.gapRow};`);
      if (layout.gapColumn) decls.push(`column-gap: ${layout.gapColumn};`);
    }
    if (layout.contentWidth === 'full') {
      decls.push('max-width: none;', 'margin: 0;');
    }
    return decls;
  }

  if (layout.direction !== previous.direction) {
    decls.push(`flex-direction: ${layout.direction};`);
  }
  if (forceWrap || layout.wrap !== previous.wrap) {
    const wrap = layout.wrap ?? 'nowrap';
    if (forceWrap || layout.wrap) decls.push(`flex-wrap: ${wrap};`);
  }
  if (layout.justifyContent && layout.justifyContent !== previous.justifyContent) {
    decls.push(`justify-content: ${layout.justifyContent};`);
  }
  if (layout.alignItems && layout.alignItems !== previous.alignItems) {
    decls.push(`align-items: ${layout.alignItems};`);
  }
  if (layout.alignContent && layout.alignContent !== previous.alignContent) {
    decls.push(`align-content: ${layout.alignContent};`);
  }

  const rowChanged = layout.gapRow !== previous.gapRow;
  const columnChanged = layout.gapColumn !== previous.gapColumn;
  if (rowChanged && columnChanged && layout.gapRow && layout.gapColumn) {
    decls.push(`gap: ${layout.gapRow} ${layout.gapColumn};`);
  } else {
    if (rowChanged && layout.gapRow) decls.push(`row-gap: ${layout.gapRow};`);
    if (columnChanged && layout.gapColumn) decls.push(`column-gap: ${layout.gapColumn};`);
  }

  if (layout.contentWidth !== previous.contentWidth) {
    if (layout.contentWidth === 'full') {
      decls.push('max-width: none;', 'margin: 0;');
    } else {
      decls.push('max-width: var(--sb-container-width, 1200px);', 'margin: 0 auto;');
    }
  }

  return decls;
}

function ruleBlock(selector: string, decls: string[], indent = ''): string {
  const body = decls.map((decl) => `${indent}  ${decl}`).join('\n');
  return `${indent}${selector} {\n${body}\n${indent}}`;
}

function mediaBlock(
  width: number,
  root: string,
  inner: string,
  rootDecls: string[],
  innerDecls: string[],
): string {
  const rules: string[] = [];
  if (rootDecls.length > 0) rules.push(ruleBlock(root, rootDecls, '  '));
  if (innerDecls.length > 0) rules.push(ruleBlock(inner, innerDecls, '  '));
  return `@media (max-width: ${width}px) {\n${rules.join('\n')}\n}`;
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

  const desktop = resolveContainerLayout(content);
  const tablet = resolveContainerLayout(content, 'tablet');
  const mobile = resolveMobileCollapsedLayout(content);
  const root = selectors.root ?? `.sb-${id}`;
  const inner = selectors.inner ?? `.sb-${id} > .sb-container-inner`;

  const parts = [
    ruleBlock(root, rootDeclarations(desktop)),
    ruleBlock(inner, innerDeclarations(desktop)),
  ];

  const tabletWidth = settings.layout.breakpoints.tablet;
  if (Number.isFinite(tabletWidth) && tabletWidth > 0) {
    const rootDecls = rootDeclarations(tablet, desktop);
    const innerDecls = innerDeclarations(tablet, desktop);
    if (rootDecls.length > 0 || innerDecls.length > 0) {
      parts.push(mediaBlock(tabletWidth, root, inner, rootDecls, innerDecls));
    }
  }

  const mobileWidth = settings.layout.breakpoints.mobile;
  if (Number.isFinite(mobileWidth) && mobileWidth > 0) {
    const rootDecls = rootDeclarations(mobile, tablet, true);
    const innerDecls = innerDeclarations(mobile, tablet, true);
    parts.push(mediaBlock(mobileWidth, root, inner, rootDecls, innerDecls));
  }

  return parts.join('\n\n');
}

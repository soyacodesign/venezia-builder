// core/compiler/css.ts
import type {
  GlobalSettings,
  StyleProps,
  HoverStyleProps,
  TransitionProps,
  TransitionEasing,
  TokenOrValue,
  CssColor,
  CssFontFamily,
  TypographyValue,
  MarginValue,
  SpacingValue,
} from '../types/index.js';
import { isCssIdentifier, isCssLength, isSafeColorValue } from '../security/cssValues.js';
import { parseCustomCss, serializeCustomCss } from '../security/customCss.js';

const ID_REGEX = /^-?[_a-zA-Z][_a-zA-Z0-9-]*$/;

const CSS_GENERIC_FONTS: ReadonlySet<string> = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'emoji',
  'fangsong',
]);

export class InvalidIdentifierError extends Error {
  constructor(id: string) {
    super(`Invalid block id for CSS selector: "${id}"`);
    this.name = 'InvalidIdentifierError';
  }
}

export function resolveColor(t: TokenOrValue<CssColor>, settings: GlobalSettings): string | null {
  if (t.source === 'global') {
    const exists = settings.colors.some((c) => c.id === t.tokenId);
    if (!exists) return null;
    return `var(--sb-c-${t.tokenId})`;
  }
  return isSafeColorValue(t.value) ? t.value : null;
}

export function resolveFont(
  t: TokenOrValue<CssFontFamily>,
  settings: GlobalSettings,
): string | null {
  if (t.source === 'global') {
    const exists = settings.fonts.some((f) => f.id === t.tokenId);
    if (!exists) return null;
    return `var(--sb-f-${t.tokenId})`;
  }
  const formatted = formatFontFamily(t.value);
  return formatted.length > 0 ? formatted : null;
}

export function formatFontFamily(family: string): string {
  // 1. Remove control characters (charCode < 0x20 or == 0x7f)
  let sanitized = '';
  for (let i = 0; i < family.length; i++) {
    const code = family.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      sanitized += family.charAt(i);
    }
  }

  // 2. Split by comma, trim, discard empty parts
  const rawParts = sanitized.split(',');
  const cleanParts: string[] = [];

  for (const rawPart of rawParts) {
    const part = rawPart.trim();
    if (part.length === 0) continue;

    // Unquote if outer quotes present
    let unquoted = part;
    if (
      (unquoted.startsWith('"') && unquoted.endsWith('"') && unquoted.length >= 2) ||
      (unquoted.startsWith("'") && unquoted.endsWith("'") && unquoted.length >= 2)
    ) {
      unquoted = unquoted.slice(1, -1).trim();
    }

    if (unquoted.length === 0) continue;

    // 3. If CSS generic font family, emit without quotes
    if (CSS_GENERIC_FONTS.has(unquoted.toLowerCase())) {
      cleanParts.push(unquoted.toLowerCase());
    } else {
      // 4. Strip backslashes and double quotes, wrap in double quotes
      const safe = unquoted.replace(/[\\"]/g, '').trim();
      if (safe.length > 0) {
        cleanParts.push(`"${safe}"`);
      }
    }
  }

  // 5. If empty result, return ''
  return cleanParts.join(', ');
}

export interface GlobalCssOptions {
  usedColorIds?: ReadonlySet<string>;
  usedFontIds?: ReadonlySet<string>;
  /**
   * Optional CSS scope root (simple class selector such as `.canvas-container`).
   * When provided, `:root` variables and element rules (`body`, headings) are
   * emitted against that scope instead of the document. Published output does
   * not pass this option; the editor uses it to isolate its live canvas.
   */
  scopeSelector?: string;
}

const SCOPE_SELECTOR_PATTERN = /^\.[A-Za-z_][A-Za-z0-9_-]*$/;

export function collectUsedGlobalTokenIds(css: string): {
  colorIds: Set<string>;
  fontIds: Set<string>;
} {
  const colorIds = new Set<string>();
  const fontIds = new Set<string>();
  const colorPattern = /var\(--sb-c-([A-Za-z0-9_-]+)/g;
  const fontPattern = /var\(--sb-f-([A-Za-z0-9_-]+)/g;
  let match: RegExpExecArray | null;
  while ((match = colorPattern.exec(css)) !== null) {
    const id = match[1];
    if (id) colorIds.add(id);
  }
  while ((match = fontPattern.exec(css)) !== null) {
    const id = match[1];
    if (id) fontIds.add(id);
  }
  return { colorIds, fontIds };
}

export function compileGlobalCss(settings: GlobalSettings, options?: GlobalCssOptions): string {
  const scopeSelector =
    options?.scopeSelector && SCOPE_SELECTOR_PATTERN.test(options.scopeSelector)
      ? options.scopeSelector
      : null;
  const rootSelector = scopeSelector ?? ':root';
  const internalColorIds = new Set<string>();
  const internalFontIds = new Set<string>();
  if (settings.background?.color && settings.background.color.source === 'global') {
    internalColorIds.add(settings.background.color.tokenId);
  }
  if (settings.background?.gradient) {
    if (settings.background.gradient.from.source === 'global') {
      internalColorIds.add(settings.background.gradient.from.tokenId);
    }
    if (settings.background.gradient.to.source === 'global') {
      internalColorIds.add(settings.background.gradient.to.tokenId);
    }
  }
  if (settings.buttons?.color?.source === 'global') {
    internalColorIds.add(settings.buttons.color.tokenId);
  }
  if (settings.buttons?.backgroundColor?.source === 'global') {
    internalColorIds.add(settings.buttons.backgroundColor.tokenId);
  }
  for (const typography of Object.values(settings.typographyPresets)) {
    if (typography.font.source === 'global') internalFontIds.add(typography.font.tokenId);
  }
  const usedColorIds = options?.usedColorIds;
  const usedFontIds = options?.usedFontIds;
  const vars: string[] = [];

  for (const c of settings.colors) {
    if (!isCssIdentifier(c.id) || !isSafeColorValue(c.value)) continue;
    if (usedColorIds && !usedColorIds.has(c.id) && !internalColorIds.has(c.id)) continue;
    vars.push(`  --sb-c-${c.id}: ${c.value};`);
  }

  for (const f of settings.fonts) {
    if (!isCssIdentifier(f.id)) continue;
    if (usedFontIds && !usedFontIds.has(f.id) && !internalFontIds.has(f.id)) continue;
    const familyFormatted = formatFontFamily(f.family);
    const fallbackFormatted = formatFontFamily(f.fallback);
    const parts: string[] = [];
    if (familyFormatted.length > 0) parts.push(familyFormatted);
    if (fallbackFormatted.length > 0) parts.push(fallbackFormatted);

    if (parts.length > 0) {
      vars.push(`  --sb-f-${f.id}: ${parts.join(', ')};`);
    }
  }

  if (settings.borderRadius && isCssLength(settings.borderRadius)) {
    vars.push(`  --sb-border-radius: ${settings.borderRadius};`);
  }

  if (
    typeof settings.layout.containerWidth === 'number' &&
    Number.isFinite(settings.layout.containerWidth) &&
    settings.layout.containerWidth > 0
  ) {
    vars.push(`  --sb-container-width: ${settings.layout.containerWidth}px;`);
  }

  if (settings.layout.sectionGap && isCssLength(settings.layout.sectionGap)) {
    vars.push(`  --sb-section-gap: ${settings.layout.sectionGap};`);
  }

  const backgroundDecls: string[] = [];
  if (settings.background) {
    if (settings.background.color) {
      const color = resolveColor(settings.background.color, settings);
      if (color) {
        vars.push(`  --sb-page-bg-color: ${color};`);
        backgroundDecls.push('background-color: var(--sb-page-bg-color);');
      }
    }
    if (settings.background.gradient) {
      const from = resolveColor(settings.background.gradient.from, settings);
      const to = resolveColor(settings.background.gradient.to, settings);
      const angle = settings.background.gradient.angle;
      if (from && to && Number.isFinite(angle) && angle >= 0 && angle <= 360) {
        vars.push(`  --sb-page-bg-image: linear-gradient(${angle}deg, ${from}, ${to});`);
        backgroundDecls.push('background-image: var(--sb-page-bg-image);');
      }
    }
  }

  if (settings.buttons) {
    if (settings.buttons.color) {
      const color = resolveColor(settings.buttons.color, settings);
      if (color) vars.push(`  --sb-button-color: ${color};`);
    }
    if (settings.buttons.backgroundColor) {
      const color = resolveColor(settings.buttons.backgroundColor, settings);
      if (color) vars.push(`  --sb-button-bg: ${color};`);
    }
    const buttonLength = (value: string | undefined): string | null =>
      value && isCssLength(value) && !value.startsWith('-') ? value : null;
    const radius = buttonLength(settings.buttons.borderRadius);
    if (radius) vars.push(`  --sb-button-radius: ${radius};`);
    const paddingY = buttonLength(settings.buttons.paddingY);
    if (paddingY) vars.push(`  --sb-button-padding-y: ${paddingY};`);
    const paddingX = buttonLength(settings.buttons.paddingX);
    if (paddingX) vars.push(`  --sb-button-padding-x: ${paddingX};`);
  }

  const tabletTypeVars: string[] = [];
  const mobileTypeVars: string[] = [];
  const baseRules: string[] = [];
  const roles = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'button'] as const;

  for (const role of roles) {
    const typography = settings.typographyPresets[role];
    if (!typography) continue;

    const font = resolveFont(typography.font, settings);
    if (font) vars.push(`  --sb-type-${role}-font: ${font};`);
    vars.push(`  --sb-type-${role}-size: ${typography.size.desktop};`);
    vars.push(`  --sb-type-${role}-weight: ${typography.weight};`);
    vars.push(`  --sb-type-${role}-line-height: ${typography.lineHeight};`);
    vars.push(`  --sb-type-${role}-letter-spacing: ${typography.letterSpacing};`);

    if (typography.size.tablet) {
      tabletTypeVars.push(`  --sb-type-${role}-size: ${typography.size.tablet};`);
    }
    if (typography.size.mobile) {
      mobileTypeVars.push(`  --sb-type-${role}-size: ${typography.size.mobile};`);
    }

    if (role !== 'button') {
      const declarations = [
        `font-family: var(--sb-type-${role}-font, inherit);`,
        `font-size: var(--sb-type-${role}-size, inherit);`,
        `font-weight: var(--sb-type-${role}-weight, inherit);`,
        `line-height: var(--sb-type-${role}-line-height, inherit);`,
        `letter-spacing: var(--sb-type-${role}-letter-spacing, normal);`,
      ];
      if (role === 'body' && backgroundDecls.length > 0) {
        declarations.push(...backgroundDecls);
      }
      const selector = scopeSelector
        ? role === 'body'
          ? scopeSelector
          : `${scopeSelector} ${role}`
        : role;
      baseRules.push(
        `${selector} {\n${declarations.map((declaration) => `  ${declaration}`).join('\n')}\n}`,
      );
    }
  }

  if (vars.length === 0) return '';

  const parts = [`${rootSelector} {\n${vars.join('\n')}\n}`];
  if (tabletTypeVars.length > 0) {
    parts.push(
      `@media (max-width: ${settings.layout.breakpoints.tablet}px) {\n  ${rootSelector} {\n${tabletTypeVars.map((v) => `  ${v}`).join('\n')}\n  }\n}`,
    );
  }
  if (mobileTypeVars.length > 0) {
    parts.push(
      `@media (max-width: ${settings.layout.breakpoints.mobile}px) {\n  ${rootSelector} {\n${mobileTypeVars.map((v) => `  ${v}`).join('\n')}\n  }\n}`,
    );
  }
  parts.push(...baseRules);
  return parts.join('\n\n');
}

interface Declarations {
  desktop: string[];
  tablet: string[];
  mobile: string[];
}

function compileTypography(
  typo: TypographyValue,
  settings: GlobalSettings,
  decls: Declarations,
): void {
  const fontVal = resolveFont(typo.font, settings);
  if (fontVal) decls.desktop.push(`font-family: ${fontVal};`);

  decls.desktop.push(`font-weight: ${typo.weight};`);
  decls.desktop.push(`line-height: ${typo.lineHeight};`);
  decls.desktop.push(`letter-spacing: ${typo.letterSpacing};`);

  if (typo.transform && typo.transform !== 'none') {
    decls.desktop.push(`text-transform: ${typo.transform};`);
  }

  // Responsive font-size
  decls.desktop.push(`font-size: ${typo.size.desktop};`);
  if (typo.size.tablet && typo.size.tablet !== typo.size.desktop) {
    decls.tablet.push(`font-size: ${typo.size.tablet};`);
  }
  if (typo.size.mobile && typo.size.mobile !== (typo.size.tablet ?? typo.size.desktop)) {
    decls.mobile.push(`font-size: ${typo.size.mobile};`);
  }

  // Responsive text-align
  if (typo.align) {
    decls.desktop.push(`text-align: ${typo.align.desktop};`);
    if (typo.align.tablet && typo.align.tablet !== typo.align.desktop) {
      decls.tablet.push(`text-align: ${typo.align.tablet};`);
    }
    if (typo.align.mobile && typo.align.mobile !== (typo.align.tablet ?? typo.align.desktop)) {
      decls.mobile.push(`text-align: ${typo.align.mobile};`);
    }
  }
}

function compilePadding(pad: SpacingValue, decls: Declarations): void {
  decls.desktop.push(`padding-top: ${pad.top};`);
  decls.desktop.push(`padding-right: ${pad.right};`);
  decls.desktop.push(`padding-bottom: ${pad.bottom};`);
  decls.desktop.push(`padding-left: ${pad.left};`);
}

function compileMargin(mar: MarginValue, decls: Declarations): void {
  decls.desktop.push(`margin-top: ${mar.top};`);
  decls.desktop.push(`margin-right: ${mar.right};`);
  decls.desktop.push(`margin-bottom: ${mar.bottom};`);
  decls.desktop.push(`margin-left: ${mar.left};`);
}

const TRANSITION_EASINGS: ReadonlySet<TransitionEasing> = new Set([
  'ease',
  'linear',
  'ease-in',
  'ease-out',
  'ease-in-out',
]);

function compileTransition(transition: TransitionProps, bucket: string[]): void {
  if (
    !Number.isFinite(transition.duration) ||
    transition.duration < 0 ||
    transition.duration > 5000
  ) {
    return;
  }
  if (!TRANSITION_EASINGS.has(transition.easing)) return;
  if (
    transition.delay !== undefined &&
    (!Number.isFinite(transition.delay) || transition.delay < 0 || transition.delay > 5000)
  ) {
    return;
  }

  if (transition.duration === 0) {
    bucket.push('transition: none;');
    return;
  }

  bucket.push(
    'transition-property: color, background-color, border-color, border-radius, box-shadow, opacity;',
  );
  bucket.push(`transition-duration: ${transition.duration}ms;`);
  bucket.push(`transition-timing-function: ${transition.easing};`);
  if (transition.delay !== undefined && transition.delay > 0) {
    bucket.push(`transition-delay: ${transition.delay}ms;`);
  }
}

function compileResponsiveStyles(
  styles: StyleProps,
  settings: GlobalSettings,
  target: 'tablet' | 'mobile',
  decls: Declarations,
): void {
  const bucket = decls[target];

  if (styles.color) {
    const color = resolveColor(styles.color, settings);
    if (color) bucket.push(`color: ${color};`);
  }
  if (styles.backgroundColor) {
    const background = resolveColor(styles.backgroundColor, settings);
    if (background) bucket.push(`background-color: ${background};`);
  }
  if (styles.gradient) {
    const from = resolveColor(styles.gradient.from, settings);
    const to = resolveColor(styles.gradient.to, settings);
    if (from && to) {
      bucket.push(`background: linear-gradient(${styles.gradient.angle}deg, ${from}, ${to});`);
    }
  }
  if (styles.typography) {
    const typography = styles.typography;
    const font = resolveFont(typography.font, settings);
    if (font) bucket.push(`font-family: ${font};`);
    bucket.push(`font-weight: ${typography.weight};`);
    bucket.push(`line-height: ${typography.lineHeight};`);
    bucket.push(`letter-spacing: ${typography.letterSpacing};`);
    if (typography.transform && typography.transform !== 'none') {
      bucket.push(`text-transform: ${typography.transform};`);
    }
    bucket.push(`font-size: ${typography.size[target] ?? typography.size.desktop};`);
    const align = typography.align?.[target] ?? typography.align?.desktop;
    if (align) bucket.push(`text-align: ${align};`);
  }
  if (styles.padding) {
    bucket.push(`padding-top: ${styles.padding.top};`);
    bucket.push(`padding-right: ${styles.padding.right};`);
    bucket.push(`padding-bottom: ${styles.padding.bottom};`);
    bucket.push(`padding-left: ${styles.padding.left};`);
  }
  if (styles.margin) {
    bucket.push(`margin-top: ${styles.margin.top};`);
    bucket.push(`margin-right: ${styles.margin.right};`);
    bucket.push(`margin-bottom: ${styles.margin.bottom};`);
    bucket.push(`margin-left: ${styles.margin.left};`);
  }
  if (styles.borderRadius) bucket.push(`border-radius: ${styles.borderRadius};`);
  if (styles.border) {
    const color = resolveColor(styles.border.color, settings);
    if (color) bucket.push(`border: ${styles.border.width} ${styles.border.style} ${color};`);
  }
  if (styles.opacity !== undefined) bucket.push(`opacity: ${styles.opacity};`);
  if (styles.transition) compileTransition(styles.transition, bucket);
  if (styles.shadow && styles.shadow !== 'none') {
    const shadows: Record<string, string> = {
      sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      custom: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    };
    const shadow = shadows[styles.shadow];
    if (shadow) bucket.push(`box-shadow: ${shadow};`);
  }
}

export function compileVisibilityCss(settings: GlobalSettings): string {
  const rules: string[] = [];
  const tablet = settings.layout.breakpoints.tablet;
  const mobile = settings.layout.breakpoints.mobile;

  if (Number.isFinite(tablet) && tablet > 0) {
    rules.push(
      `@media (max-width: ${tablet}px) {\n  .sb-hide-tablet {\n    display: none !important;\n  }\n}`,
    );
  }
  if (Number.isFinite(mobile) && mobile > 0) {
    rules.push(
      `@media (max-width: ${mobile}px) {\n  .sb-hide-mobile {\n    display: none !important;\n  }\n}`,
    );
  }

  return rules.join('\n\n');
}

function compileHoverDeclarations(hover: HoverStyleProps, settings: GlobalSettings): string[] {
  const decls: string[] = [];

  if (hover.color) {
    const color = resolveColor(hover.color, settings);
    if (color) decls.push(`color: ${color};`);
  }
  if (hover.backgroundColor) {
    const background = resolveColor(hover.backgroundColor, settings);
    if (background) decls.push(`background-color: ${background};`);
  }
  if (hover.gradient) {
    const from = resolveColor(hover.gradient.from, settings);
    const to = resolveColor(hover.gradient.to, settings);
    if (from && to)
      decls.push(`background: linear-gradient(${hover.gradient.angle}deg, ${from}, ${to});`);
  }
  if (hover.borderRadius) decls.push(`border-radius: ${hover.borderRadius};`);
  if (hover.border) {
    const color = resolveColor(hover.border.color, settings);
    if (color) decls.push(`border: ${hover.border.width} ${hover.border.style} ${color};`);
  }
  if (hover.shadow !== undefined) {
    if (hover.shadow === 'none') {
      decls.push('box-shadow: none;');
    } else {
      const shadows: Record<string, string> = {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        custom: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      };
      const shadow = shadows[hover.shadow];
      if (shadow) decls.push(`box-shadow: ${shadow};`);
    }
  }
  if (hover.opacity !== undefined) decls.push(`opacity: ${hover.opacity};`);

  return decls;
}

function compileHoverRule(
  id: string,
  hover: HoverStyleProps,
  settings: GlobalSettings,
  media: string,
): string | null {
  const hoverDecls = compileHoverDeclarations(hover, settings);
  if (hoverDecls.length === 0) return null;
  return `${media} {\n  .sb-${id}:hover {\n${hoverDecls
    .map((declaration) => `    ${declaration}`)
    .join('\n')}\n  }\n}`;
}

export function compileBlockCss(
  id: string,
  styles: StyleProps,
  breakpoints: GlobalSettings['layout']['breakpoints'],
  settings: GlobalSettings,
  responsive?: { tablet?: StyleProps; mobile?: StyleProps },
  customCss?: string,
): string {
  if (!ID_REGEX.test(id)) {
    throw new InvalidIdentifierError(id);
  }

  const decls: Declarations = { desktop: [], tablet: [], mobile: [] };

  if (styles.color) {
    const col = resolveColor(styles.color, settings);
    if (col) decls.desktop.push(`color: ${col};`);
  }

  if (styles.backgroundColor) {
    const bg = resolveColor(styles.backgroundColor, settings);
    if (bg) decls.desktop.push(`background-color: ${bg};`);
  }

  if (styles.gradient) {
    const from = resolveColor(styles.gradient.from, settings);
    const to = resolveColor(styles.gradient.to, settings);
    if (from && to) {
      decls.desktop.push(
        `background: linear-gradient(${styles.gradient.angle}deg, ${from}, ${to});`,
      );
    }
  }

  if (styles.typography) {
    compileTypography(styles.typography, settings, decls);
  }

  if (styles.padding) {
    compilePadding(styles.padding, decls);
  }

  if (styles.margin) {
    compileMargin(styles.margin, decls);
  }

  if (styles.borderRadius) {
    decls.desktop.push(`border-radius: ${styles.borderRadius};`);
  }

  if (styles.border) {
    const bColor = resolveColor(styles.border.color, settings);
    if (bColor) {
      decls.desktop.push(`border: ${styles.border.width} ${styles.border.style} ${bColor};`);
    }
  }

  if (styles.opacity !== undefined) {
    decls.desktop.push(`opacity: ${styles.opacity};`);
  }

  if (styles.transition) compileTransition(styles.transition, decls.desktop);

  if (styles.shadow && styles.shadow !== 'none') {
    const shadows: Record<string, string> = {
      sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      custom: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    };
    if (shadows[styles.shadow]) {
      decls.desktop.push(`box-shadow: ${shadows[styles.shadow]};`);
    }
  }

  if (responsive?.tablet) {
    compileResponsiveStyles(responsive.tablet, settings, 'tablet', decls);
  }
  if (responsive?.mobile) {
    compileResponsiveStyles(responsive.mobile, settings, 'mobile', decls);
  }

  const parts: string[] = [];

  if (decls.desktop.length > 0) {
    parts.push(`.sb-${id} {\n${decls.desktop.map((d) => `  ${d}`).join('\n')}\n}`);
  }

  if (decls.tablet.length > 0) {
    parts.push(
      `@media (max-width: ${breakpoints.tablet}px) {\n  .sb-${id} {\n${decls.tablet
        .map((d) => `    ${d}`)
        .join('\n')}\n  }\n}`,
    );
  }

  if (decls.mobile.length > 0) {
    parts.push(
      `@media (max-width: ${breakpoints.mobile}px) {\n  .sb-${id} {\n${decls.mobile
        .map((d) => `    ${d}`)
        .join('\n')}\n  }\n}`,
    );
  }

  if (styles.hover) {
    const rule = compileHoverRule(id, styles.hover, settings, '@media (hover: hover)');
    if (rule) parts.push(rule);
  }

  if (responsive?.tablet?.hover) {
    const rule = compileHoverRule(
      id,
      responsive.tablet.hover,
      settings,
      `@media (hover: hover) and (max-width: ${breakpoints.tablet}px)`,
    );
    if (rule) parts.push(rule);
  }

  if (responsive?.mobile?.hover) {
    const rule = compileHoverRule(
      id,
      responsive.mobile.hover,
      settings,
      `@media (hover: hover) and (max-width: ${breakpoints.mobile}px)`,
    );
    if (rule) parts.push(rule);
  }

  if (customCss !== undefined) {
    const parsedCustomCss = parseCustomCss(customCss);
    if (parsedCustomCss.ok && parsedCustomCss.declarations.length > 0) {
      const declarations = serializeCustomCss(parsedCustomCss.declarations)
        .split('\n')
        .map((line) => `  ${line}`)
        .join('\n');
      parts.push(`.sb-${id} {\n${declarations}\n}`);
    }
  }

  return parts.join('\n\n');
}

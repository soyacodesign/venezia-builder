// core/compiler/css.ts
import type {
  GlobalSettings,
  StyleProps,
  TokenOrValue,
  CssColor,
  CssFontFamily,
  TypographyValue,
  MarginValue,
  SpacingValue,
} from '../types/index.js';
import { isCssIdentifier, isCssLength, isSafeColorValue } from '../security/cssValues.js';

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

export function compileGlobalCss(settings: GlobalSettings): string {
  const vars: string[] = [];

  for (const c of settings.colors) {
    if (isCssIdentifier(c.id) && isSafeColorValue(c.value)) {
      vars.push(`  --sb-c-${c.id}: ${c.value};`);
    }
  }

  for (const f of settings.fonts) {
    if (!isCssIdentifier(f.id)) continue;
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

  if (vars.length === 0) return '';
  return `:root {\n${vars.join('\n')}\n}`;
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

export function compileBlockCss(
  id: string,
  styles: StyleProps,
  breakpoints: GlobalSettings['layout']['breakpoints'],
  settings: GlobalSettings,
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

  return parts.join('\n\n');
}

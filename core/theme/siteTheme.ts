// core/theme/siteTheme.ts
//
// Versioned site/pack theme contract. A SiteTheme is supplied at the
// render/editor boundary, outside SavedPage, and layers over page global
// settings: core defaults < page settings < site theme < block overrides.
import type { GlobalSettings, GlobalBackground, GlobalButtonStyles } from '../types/global.js';
import type {
  CssColor,
  CssFontFamily,
  CssLength,
  FontWeight,
  TokenOrValue,
} from '../types/styles.js';
import {
  isCssIdentifier,
  isCssLength,
  isSafeColorValue,
  isSafeFontFamily,
} from '../security/cssValues.js';

export const SITE_THEME_VERSION = 1 as const;
export const SITE_THEME_ID_PATTERN = /^[a-z][a-z0-9_-]{0,63}$/;
export const MAX_SITE_THEME_COLORS = 64;
export const MAX_SITE_THEME_FONTS = 16;
export const MAX_SITE_THEME_CSS_LENGTH = 200_000;

export const SEMANTIC_COLOR_TOKENS = [
  'bg',
  'surface',
  'text',
  'muted',
  'border',
  'accent',
  'on-accent',
] as const;
export type SemanticColorToken = (typeof SEMANTIC_COLOR_TOKENS)[number];

export interface SiteThemeFont {
  family: CssFontFamily;
  fallback: CssFontFamily;
  weights?: FontWeight[];
}

export interface SiteThemeDark {
  mode?: 'media' | 'attribute';
  colors?: Record<string, CssColor>;
  semantic?: Partial<Record<SemanticColorToken, TokenOrValue<CssColor>>>;
}

export interface SiteTheme {
  version: 1;
  id: string;
  name?: string;
  colors?: Record<string, CssColor>;
  fonts?: Record<string, SiteThemeFont>;
  semantic?: Partial<Record<SemanticColorToken, TokenOrValue<CssColor>>>;
  borderRadius?: CssLength;
  background?: GlobalBackground;
  buttons?: GlobalButtonStyles;
  dark?: SiteThemeDark;
  css?: string;
}

export type SiteThemeErrorCode = 'invalid_theme';

export class SiteThemeError extends Error {
  readonly code: SiteThemeErrorCode;

  constructor(message: string) {
    super(message);
    this.name = 'SiteThemeError';
    this.code = 'invalid_theme';
  }
}

const THEME_KEYS = new Set([
  'version',
  'id',
  'name',
  'colors',
  'fonts',
  'semantic',
  'borderRadius',
  'background',
  'buttons',
  'dark',
  'css',
]);
const DARK_KEYS = new Set(['mode', 'colors', 'semantic']);
const FONT_WEIGHTS: ReadonlySet<number> = new Set([100, 200, 300, 400, 500, 600, 700, 800, 900]);
const SEMANTIC_SET: ReadonlySet<string> = new Set(SEMANTIC_COLOR_TOKENS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSafeText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 200 &&
    !hasControlCharacters(value)
  );
}

function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

function isLiteralColor(value: unknown): value is CssColor {
  return typeof value === 'string' && isSafeColorValue(value) && !value.trim().startsWith('var(');
}

function validateColorMap(input: unknown, label: string): Record<string, CssColor> | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) throw new SiteThemeError(`${label} must be an object`);
  const entries = Object.entries(input);
  if (entries.length > MAX_SITE_THEME_COLORS) {
    throw new SiteThemeError(`${label} cannot contain more than ${MAX_SITE_THEME_COLORS} colors`);
  }
  const result: Record<string, CssColor> = {};
  for (const [id, value] of entries) {
    if (!isCssIdentifier(id) || id.length > 64) {
      throw new SiteThemeError(`${label} has an invalid color id: ${id}`);
    }
    if (!isLiteralColor(value)) {
      throw new SiteThemeError(`${label}.${id} must be a literal CSS color`);
    }
    result[id] = value;
  }
  return result;
}

function validateTokenOrValue(input: unknown, label: string): TokenOrValue<CssColor> {
  if (!isRecord(input)) throw new SiteThemeError(`${label} must be a color token or value`);
  for (const key of Object.keys(input)) {
    if (key !== 'source' && key !== 'tokenId' && key !== 'value') {
      throw new SiteThemeError(`${label} has an unknown field: ${key}`);
    }
  }
  const source = input['source'];
  if (source === 'global') {
    const tokenId = input['tokenId'];
    if (typeof tokenId !== 'string' || !isCssIdentifier(tokenId) || tokenId.length > 64) {
      throw new SiteThemeError(`${label} has an invalid global tokenId`);
    }
    return { source: 'global', tokenId };
  }
  if (source === 'custom') {
    const value = input['value'];
    if (typeof value !== 'string' || !isSafeColorValue(value)) {
      throw new SiteThemeError(`${label} has an invalid color value`);
    }
    return { source: 'custom', value };
  }
  throw new SiteThemeError(`${label} source must be "global" or "custom"`);
}

function validateSemanticMap(
  input: unknown,
  label: string,
): Partial<Record<SemanticColorToken, TokenOrValue<CssColor>>> | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) throw new SiteThemeError(`${label} must be an object`);
  const result: Partial<Record<SemanticColorToken, TokenOrValue<CssColor>>> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!SEMANTIC_SET.has(key)) {
      throw new SiteThemeError(`${label} has an unknown semantic token: ${key}`);
    }
    result[key as SemanticColorToken] = validateTokenOrValue(value, `${label}.${key}`);
  }
  return result;
}

function validateFonts(input: unknown): Record<string, SiteThemeFont> | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) throw new SiteThemeError('fonts must be an object');
  const entries = Object.entries(input);
  if (entries.length > MAX_SITE_THEME_FONTS) {
    throw new SiteThemeError(`fonts cannot contain more than ${MAX_SITE_THEME_FONTS} entries`);
  }
  const result: Record<string, SiteThemeFont> = {};
  for (const [id, raw] of entries) {
    if (!isCssIdentifier(id) || id.length > 64) {
      throw new SiteThemeError(`fonts has an invalid font id: ${id}`);
    }
    if (!isRecord(raw)) throw new SiteThemeError(`fonts.${id} must be an object`);
    for (const key of Object.keys(raw)) {
      if (key !== 'family' && key !== 'fallback' && key !== 'weights') {
        throw new SiteThemeError(`fonts.${id} has an unknown field: ${key}`);
      }
    }
    const family = raw['family'];
    const fallback = raw['fallback'];
    if (typeof family !== 'string' || !isSafeFontFamily(family)) {
      throw new SiteThemeError(`fonts.${id}.family is invalid`);
    }
    if (typeof fallback !== 'string' || !isSafeFontFamily(fallback)) {
      throw new SiteThemeError(`fonts.${id}.fallback is invalid`);
    }
    const rawWeights = raw['weights'];
    let weights: FontWeight[] | undefined;
    if (rawWeights !== undefined) {
      if (!Array.isArray(rawWeights) || rawWeights.length === 0 || rawWeights.length > 9) {
        throw new SiteThemeError(`fonts.${id}.weights must be a non-empty array`);
      }
      weights = [];
      for (const weight of rawWeights) {
        if (typeof weight !== 'number' || !FONT_WEIGHTS.has(weight)) {
          throw new SiteThemeError(`fonts.${id}.weights has an invalid weight`);
        }
        weights.push(weight as FontWeight);
      }
    }
    const font: SiteThemeFont = { family, fallback };
    if (weights) font.weights = weights;
    result[id] = font;
  }
  return result;
}

function validateBackground(input: unknown): GlobalBackground | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) throw new SiteThemeError('background must be an object');
  for (const key of Object.keys(input)) {
    if (key !== 'color' && key !== 'gradient') {
      throw new SiteThemeError(`background has an unknown field: ${key}`);
    }
  }
  const background: GlobalBackground = {};
  if (input['color'] !== undefined) {
    background.color = validateTokenOrValue(input['color'], 'background.color');
  }
  if (input['gradient'] !== undefined) {
    const gradient = input['gradient'];
    if (!isRecord(gradient)) throw new SiteThemeError('background.gradient must be an object');
    for (const key of Object.keys(gradient)) {
      if (key !== 'from' && key !== 'to' && key !== 'angle') {
        throw new SiteThemeError(`background.gradient has an unknown field: ${key}`);
      }
    }
    const angle = gradient['angle'];
    if (typeof angle !== 'number' || !Number.isFinite(angle) || angle < 0 || angle > 360) {
      throw new SiteThemeError('background.gradient.angle must be between 0 and 360');
    }
    background.gradient = {
      from: validateTokenOrValue(gradient['from'], 'background.gradient.from'),
      to: validateTokenOrValue(gradient['to'], 'background.gradient.to'),
      angle,
    };
  }
  return background;
}

function validateButtons(input: unknown): GlobalButtonStyles | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) throw new SiteThemeError('buttons must be an object');
  const allowed = new Set(['color', 'backgroundColor', 'borderRadius', 'paddingY', 'paddingX']);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) throw new SiteThemeError(`buttons has an unknown field: ${key}`);
  }
  const buttons: GlobalButtonStyles = {};
  if (input['color'] !== undefined) {
    buttons.color = validateTokenOrValue(input['color'], 'buttons.color');
  }
  if (input['backgroundColor'] !== undefined) {
    buttons.backgroundColor = validateTokenOrValue(
      input['backgroundColor'],
      'buttons.backgroundColor',
    );
  }
  for (const key of ['borderRadius', 'paddingY', 'paddingX'] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || !isCssLength(value) || value.startsWith('-')) {
      throw new SiteThemeError(`buttons.${key} must be a non-negative CSS length`);
    }
    buttons[key] = value;
  }
  return buttons;
}

export function parseSiteTheme(input: unknown): SiteTheme {
  if (!isRecord(input)) throw new SiteThemeError('Site theme must be an object');
  for (const key of Object.keys(input)) {
    if (!THEME_KEYS.has(key)) throw new SiteThemeError(`Unknown site theme field: ${key}`);
  }
  if (input['version'] !== SITE_THEME_VERSION) {
    throw new SiteThemeError('Site theme version must be 1');
  }
  const id = input['id'];
  if (typeof id !== 'string' || !SITE_THEME_ID_PATTERN.test(id)) {
    throw new SiteThemeError('Site theme id must match ^[a-z][a-z0-9_-]{0,63}$');
  }
  const theme: SiteTheme = { version: SITE_THEME_VERSION, id };
  const name = input['name'];
  if (name !== undefined) {
    if (!isSafeText(name)) throw new SiteThemeError('Site theme name is invalid');
    theme.name = name;
  }
  const colors = validateColorMap(input['colors'], 'colors');
  if (colors) theme.colors = colors;
  const fonts = validateFonts(input['fonts']);
  if (fonts) theme.fonts = fonts;
  const semantic = validateSemanticMap(input['semantic'], 'semantic');
  if (semantic) theme.semantic = semantic;
  const borderRadius = input['borderRadius'];
  if (borderRadius !== undefined) {
    if (typeof borderRadius !== 'string' || !isCssLength(borderRadius)) {
      throw new SiteThemeError('Site theme borderRadius is invalid');
    }
    theme.borderRadius = borderRadius;
  }
  const background = validateBackground(input['background']);
  if (background) theme.background = background;
  const buttons = validateButtons(input['buttons']);
  if (buttons) theme.buttons = buttons;

  const rawDark = input['dark'];
  if (rawDark !== undefined) {
    if (!isRecord(rawDark)) throw new SiteThemeError('dark must be an object');
    for (const key of Object.keys(rawDark)) {
      if (!DARK_KEYS.has(key)) throw new SiteThemeError(`dark has an unknown field: ${key}`);
    }
    const dark: SiteThemeDark = {};
    const mode = rawDark['mode'];
    if (mode !== undefined) {
      if (mode !== 'media' && mode !== 'attribute') {
        throw new SiteThemeError('dark.mode must be "media" or "attribute"');
      }
      dark.mode = mode;
    }
    const darkColors = validateColorMap(rawDark['colors'], 'dark.colors');
    if (darkColors) dark.colors = darkColors;
    const darkSemantic = validateSemanticMap(rawDark['semantic'], 'dark.semantic');
    if (darkSemantic) dark.semantic = darkSemantic;
    theme.dark = dark;
  }

  const css = input['css'];
  if (css !== undefined) {
    if (typeof css !== 'string' || css.length > MAX_SITE_THEME_CSS_LENGTH) {
      throw new SiteThemeError(
        `Site theme css must be a string up to ${MAX_SITE_THEME_CSS_LENGTH} characters`,
      );
    }
    theme.css = css;
  }
  return theme;
}

function mergeFont(
  existing: GlobalSettings['fonts'][number] | undefined,
  id: string,
  font: SiteThemeFont,
): GlobalSettings['fonts'][number] {
  return {
    id,
    name: existing?.name ?? id,
    family: font.family,
    fallback: font.fallback,
    weights: [...(font.weights ?? existing?.weights ?? [400, 700])],
  };
}

/**
 * Returns a new GlobalSettings with the site theme layered on top of the page
 * settings (theme wins for every field it declares). Does not mutate inputs.
 */
export function applySiteTheme(settings: GlobalSettings, theme?: SiteTheme | null): GlobalSettings {
  if (!theme) return settings;
  const colors = settings.colors.map((color) => ({ ...color }));
  for (const [id, value] of Object.entries(theme.colors ?? {})) {
    const existing = colors.find((color) => color.id === id);
    if (existing) existing.value = value;
    else colors.push({ id, name: id, value });
  }

  const fonts = settings.fonts.map((font) => ({ ...font, weights: [...font.weights] }));
  for (const [id, font] of Object.entries(theme.fonts ?? {})) {
    const existingIndex = fonts.findIndex((entry) => entry.id === id);
    const existing = existingIndex >= 0 ? fonts[existingIndex] : undefined;
    const merged = mergeFont(existing, id, font);
    if (existingIndex >= 0) fonts[existingIndex] = merged;
    else fonts.push(merged);
  }

  const merged: GlobalSettings = {
    ...settings,
    colors,
    fonts,
    borderRadius: theme.borderRadius ?? settings.borderRadius,
  };
  if (theme.background) {
    const background: GlobalBackground = { ...(settings.background ?? {}), ...theme.background };
    merged.background = background;
  }
  if (theme.buttons) {
    merged.buttons = { ...(settings.buttons ?? {}), ...theme.buttons };
  }
  return merged;
}

const SEMANTIC_DEFAULTS: Record<SemanticColorToken, string> = {
  bg: 'var(--sb-c-background, #ffffff)',
  surface: 'var(--sb-c-surface, var(--sb-c-background, #ffffff))',
  text: 'var(--sb-c-text, #0f172a)',
  muted: 'var(--sb-c-secondary, #475569)',
  border: 'var(--sb-c-border, #e5e7eb)',
  accent: 'var(--sb-c-primary, #2563eb)',
  'on-accent': 'var(--sb-c-on-accent, #ffffff)',
};

function resolveThemeColorRef(
  ref: TokenOrValue<CssColor>,
  knownTokenIds: ReadonlySet<string>,
  label: string,
): string {
  if (ref.source === 'global') {
    if (!knownTokenIds.has(ref.tokenId)) {
      throw new SiteThemeError(`${label} references an unknown color token: ${ref.tokenId}`);
    }
    return `var(--sb-c-${ref.tokenId})`;
  }
  if (!isSafeColorValue(ref.value)) {
    throw new SiteThemeError(`${label} has an invalid color value`);
  }
  return ref.value;
}

function assertThemeRefs(
  settings: GlobalSettings,
  theme: SiteTheme,
  knownTokenIds: ReadonlySet<string>,
): void {
  if (theme.background?.color) {
    resolveThemeColorRef(theme.background.color, knownTokenIds, 'background.color');
  }
  if (theme.background?.gradient) {
    resolveThemeColorRef(theme.background.gradient.from, knownTokenIds, 'background.gradient.from');
    resolveThemeColorRef(theme.background.gradient.to, knownTokenIds, 'background.gradient.to');
  }
  for (const [key, value] of Object.entries(theme.buttons ?? {})) {
    if (key === 'color' || key === 'backgroundColor') {
      if (value) resolveThemeColorRef(value, knownTokenIds, `buttons.${key}`);
    }
  }
  void settings;
}

export interface SiteThemeCssOptions {
  /**
   * Optional CSS scope root (simple class selector such as `.canvas-container`).
   * When provided, `:root`/dark selectors target that scope and the pack CSS is
   * wrapped in `@scope (<scope>)` so it cannot reach outside that subtree.
   */
  scopeSelector?: string;
}

const SCOPE_SELECTOR_PATTERN = /^\.[A-Za-z_][A-Za-z0-9_-]*$/;

/**
 * Compiles the theme-only CSS: semantic tokens, dark-mode overrides and the
 * pack's own CSS. `settings` must already include the theme colors/fonts
 * (use `applySiteTheme(settings, theme)`).
 */
export function compileSiteThemeCss(
  settings: GlobalSettings,
  theme: SiteTheme,
  options?: SiteThemeCssOptions,
): string {
  const scopeSelector =
    options?.scopeSelector && SCOPE_SELECTOR_PATTERN.test(options.scopeSelector)
      ? options.scopeSelector
      : null;
  const rootSelector = scopeSelector ?? ':root';
  const settingsTokenIds = new Set(settings.colors.map((color) => color.id));
  const dark = theme.dark;
  const darkTokenIds = new Set<string>([...settingsTokenIds, ...Object.keys(dark?.colors ?? {})]);
  assertThemeRefs(settings, theme, settingsTokenIds);

  const baseSemantic: string[] = [];
  for (const token of SEMANTIC_COLOR_TOKENS) {
    const ref = theme.semantic?.[token];
    const value = ref
      ? resolveThemeColorRef(ref, settingsTokenIds, `semantic.${token}`)
      : SEMANTIC_DEFAULTS[token];
    baseSemantic.push(`  --sb-color-${token}: ${value};`);
  }
  const baseLines = [...baseSemantic];
  if (dark) {
    if ((dark.mode ?? 'media') === 'media') baseLines.push('  color-scheme: light dark;');
    else baseLines.push('  color-scheme: light;');
  }
  const parts: string[] = [`${rootSelector} {\n${baseLines.join('\n')}\n}`];

  if (dark) {
    const darkDecls: string[] = [];
    if ((dark.mode ?? 'media') === 'attribute') darkDecls.push('  color-scheme: dark;');
    for (const [id, value] of Object.entries(dark.colors ?? {})) {
      darkDecls.push(`  --sb-c-${id}: ${value};`);
    }
    for (const token of SEMANTIC_COLOR_TOKENS) {
      const ref = dark.semantic?.[token];
      if (!ref) continue;
      const value = resolveThemeColorRef(ref, darkTokenIds, `dark.semantic.${token}`);
      darkDecls.push(`  --sb-color-${token}: ${value};`);
    }
    if (darkDecls.length > 0) {
      const darkRule = `{\n${darkDecls.join('\n')}\n}`;
      if ((dark.mode ?? 'media') === 'attribute') {
        const selector = scopeSelector
          ? `${scopeSelector}[data-theme="dark"], :root[data-theme="dark"] ${scopeSelector}`
          : ':root[data-theme="dark"]';
        parts.push(`${selector} ${darkRule}`);
      } else {
        parts.push(
          `@media (prefers-color-scheme: dark) {\n  ${rootSelector} ${darkRule.replace(/\n/g, '\n  ')}\n}`,
        );
      }
    }
  }

  if (theme.css && theme.css.trim().length > 0) {
    const customCss = theme.css.trim();
    parts.push(scopeSelector ? `@scope (${scopeSelector}) {\n${customCss}\n}` : customCss);
  }
  return parts.join('\n\n');
}

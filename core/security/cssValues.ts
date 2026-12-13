// core/security/cssValues.ts

export const CSS_ID_REGEX = /^-?[_a-zA-Z][_a-zA-Z0-9-]*$/;
export const CSS_LENGTH_REGEX = /^-?(\d+(\.\d+)?|\.\d+)(px|rem|em|%|vh|vw|ch|ex)$/;
export const CSS_UNITLESS_REGEX = /^-?\d+(\.\d+)?$/;
export const CSS_FUNCTION_REGEX =
  /\b(calc|clamp|min|max|url|var|image-set|attr|env|expression)\s*\(/i;

export const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export const RGB_COLOR_REGEX =
  /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?\)$/;
export const HSL_COLOR_REGEX =
  /^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?\)$/;
export const VAR_COLOR_REGEX = /^var\(--sb-c-[a-zA-Z0-9-]+\)$/;

export const FONT_PART_REGEX = /^[A-Za-z0-9][A-Za-z0-9 _-]*$/;

export const URI_SCHEME_REGEX = /^([a-z][a-z0-9+.-]*):/i;
export const URL_FORBIDDEN_CHARS_REGEX = /[<>"'`\\]/;
export const MARKUP_CHARS_REGEX = /[<>]/;
export const QUOTED_FONT_FORBIDDEN_REGEX = /[\\{};()@]/;
export const URL_LIKE_SCHEMES: ReadonlySet<string> = new Set([
  'javascript',
  'data',
  'vbscript',
  'blob',
  'file',
  'filesystem',
  'http',
  'https',
  'ftp',
  'ftps',
  'ws',
  'wss',
  'mailto',
  'tel',
  'about',
  'jar',
  'chrome',
]);

export const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;
export const ANCHOR_REGEX = /^#[A-Za-z0-9_-]+$/;
export const TEL_REGEX = /^\+?\d{6,15}$/;
export const TIME_OF_DAY_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function hasControlChar(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function stripLeadingControls(value: string): string {
  let index = 0;
  while (index < value.length && value.charCodeAt(index) <= 0x20) index += 1;
  return value.slice(index);
}

export function hasForbiddenUrlChar(value: string): boolean {
  if (URL_FORBIDDEN_CHARS_REGEX.test(value)) return true;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function looksLikeUrl(value: string): boolean {
  const normalized = stripLeadingControls(value);
  if (normalized.startsWith('//')) return true;

  const schemeMatch = URI_SCHEME_REGEX.exec(normalized);
  if (schemeMatch === null) return false;

  const scheme = (schemeMatch[1] ?? '').toLowerCase();
  if (normalized.slice(scheme.length + 1).startsWith('//')) return true;
  return URL_LIKE_SCHEMES.has(scheme);
}

export function matchNumber(match: RegExpExecArray, index: number): number | null {
  const raw = match[index];
  if (raw === undefined) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function optionalAlpha(match: RegExpExecArray, index: number): number | null | undefined {
  const raw = match[index];
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) return null;
  return parsed;
}

export function isCssIdentifier(value: string): boolean {
  return CSS_ID_REGEX.test(value);
}

export function isCssLength(value: string): boolean {
  if (value === '0') return true;
  if (CSS_FUNCTION_REGEX.test(value)) return false;
  return CSS_LENGTH_REGEX.test(value);
}

export function isCssLengthOrAuto(value: string): boolean {
  if (value === 'auto') return true;
  return isCssLength(value);
}

export function isCssUnitlessOrLength(value: string): boolean {
  if (value === 'normal') return true;
  if (CSS_FUNCTION_REGEX.test(value)) return false;
  if (CSS_UNITLESS_REGEX.test(value)) return true;
  return CSS_LENGTH_REGEX.test(value);
}

export function isSafeColorValue(value: string): boolean {
  if (value.length === 0 || value.length > 64) return false;
  if (CSS_FUNCTION_REGEX.test(value) && !VAR_COLOR_REGEX.test(value)) return false;
  if (HEX_COLOR_REGEX.test(value)) return true;

  const rgb = RGB_COLOR_REGEX.exec(value);
  if (rgb) {
    const r = matchNumber(rgb, 1);
    const g = matchNumber(rgb, 2);
    const b = matchNumber(rgb, 3);
    if (r === null || g === null || b === null) return false;
    if (r > 255 || g > 255 || b > 255) return false;
    return optionalAlpha(rgb, 4) !== null;
  }

  const hsl = HSL_COLOR_REGEX.exec(value);
  if (hsl) {
    const h = matchNumber(hsl, 1);
    const s = matchNumber(hsl, 2);
    const l = matchNumber(hsl, 3);
    if (h === null || s === null || l === null) return false;
    if (h < 0 || h > 360 || s > 100 || l > 100) return false;
    return optionalAlpha(hsl, 4) !== null;
  }

  return VAR_COLOR_REGEX.test(value);
}

export function isQuotedFontPart(part: string): boolean {
  if (part.length < 3) return false;
  const quote = part.slice(0, 1);
  if (quote !== '"' && quote !== "'") return false;
  if (part.slice(-1) !== quote) return false;
  const inner = part.slice(1, -1);
  if (inner.length === 0 || inner.length > 64) return false;
  if (QUOTED_FONT_FORBIDDEN_REGEX.test(inner)) return false;
  return !hasControlChar(inner);
}

export function isSafeFontFamily(value: string): boolean {
  if (value.length === 0 || value.length > 160) return false;
  const parts = value.split(',');
  if (parts.length > 8) return false;
  return parts.every((part) => {
    const trimmed = part.trim();
    if (trimmed.length === 0) return false;
    if (isQuotedFontPart(trimmed)) return true;
    return FONT_PART_REGEX.test(trimmed);
  });
}

export function isSafeEmail(address: string): boolean {
  return address.length > 0 && address.length <= 254 && EMAIL_REGEX.test(address);
}

export function isSafeTel(value: string): boolean {
  return TEL_REGEX.test(value.replace(/[\s().-]/g, ''));
}

export function isSafeHttpsUrl(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (hasForbiddenUrlChar(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function isSafeUrl(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (hasForbiddenUrlChar(value)) return false;
  if (value.startsWith('#')) return ANCHOR_REGEX.test(value);
  if (value.startsWith('//')) return false;

  const lowered = value.toLowerCase();
  if (lowered.startsWith('https://')) return isSafeHttpsUrl(value);
  if (lowered.startsWith('mailto:')) return isSafeEmail(value.slice(7));
  if (lowered.startsWith('tel:')) return isSafeTel(value.slice(4));
  return false;
}

export function isSafePlainText(value: string): boolean {
  return !MARKUP_CHARS_REGEX.test(value) && !hasControlChar(value);
}

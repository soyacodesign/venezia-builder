// core/security/customCss.ts
import {
  hasControlChar,
  isCssLength,
  isCssLengthOrAuto,
  isCssUnitlessOrLength,
  isSafeColorValue,
} from './cssValues.js';

export const MAX_CUSTOM_CSS_LENGTH = 2000;
export const MAX_CUSTOM_CSS_DECLARATIONS = 24;
export const MAX_CUSTOM_CSS_VALUE_LENGTH = 120;

export interface CustomCssDeclaration {
  property: string;
  value: string;
}

export type CustomCssParseResult =
  { ok: true; declarations: CustomCssDeclaration[] } | { ok: false; message: string };

function fail(message: string): CustomCssParseResult {
  return { ok: false, message };
}

function isNonNegativeLength(value: string): boolean {
  return isCssLength(value) && !value.startsWith('-');
}

function isSignedLength(value: string): boolean {
  return isCssLength(value);
}

function isAutoOrNonNegativeLength(value: string): boolean {
  return value === 'auto' || isNonNegativeLength(value);
}

function isNonNegativeLineHeight(value: string): boolean {
  return isCssUnitlessOrLength(value) && !value.startsWith('-');
}

function isOpacity(value: string): boolean {
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return false;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1;
}

function isEnum(values: readonly string[]): (value: string) => boolean {
  return (value: string) => values.includes(value);
}

const FONT_WEIGHTS = [
  'normal',
  'bold',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
] as const;

const CUSTOM_CSS_PROPERTY_VALIDATORS: Readonly<Record<string, (value: string) => boolean>> = {
  color: isSafeColorValue,
  'background-color': isSafeColorValue,
  'border-color': isSafeColorValue,
  'outline-color': isSafeColorValue,
  'text-decoration-color': isSafeColorValue,
  'caret-color': isSafeColorValue,
  'accent-color': isSafeColorValue,
  'font-size': isNonNegativeLength,
  'border-radius': isNonNegativeLength,
  'border-width': isNonNegativeLength,
  'outline-width': isNonNegativeLength,
  'outline-offset': isSignedLength,
  'padding-top': isNonNegativeLength,
  'padding-right': isNonNegativeLength,
  'padding-bottom': isNonNegativeLength,
  'padding-left': isNonNegativeLength,
  gap: isNonNegativeLength,
  'row-gap': isNonNegativeLength,
  'column-gap': isNonNegativeLength,
  'min-width': isNonNegativeLength,
  'min-height': isNonNegativeLength,
  'max-width': isNonNegativeLength,
  'max-height': isNonNegativeLength,
  'letter-spacing': isSignedLength,
  'word-spacing': isSignedLength,
  width: isAutoOrNonNegativeLength,
  height: isAutoOrNonNegativeLength,
  'margin-top': isCssLengthOrAuto,
  'margin-right': isCssLengthOrAuto,
  'margin-bottom': isCssLengthOrAuto,
  'margin-left': isCssLengthOrAuto,
  'line-height': isNonNegativeLineHeight,
  opacity: isOpacity,
  'font-weight': isEnum(FONT_WEIGHTS),
  'font-style': isEnum(['normal', 'italic', 'oblique']),
  'text-transform': isEnum(['none', 'uppercase', 'lowercase', 'capitalize']),
  'text-align': isEnum(['left', 'center', 'right', 'justify', 'start', 'end']),
  'text-decoration-line': isEnum(['none', 'underline', 'overline', 'line-through']),
  'text-decoration-style': isEnum(['solid', 'double', 'dotted', 'dashed', 'wavy']),
  'border-style': isEnum(['solid', 'dashed', 'dotted', 'double', 'none']),
  'outline-style': isEnum(['solid', 'dashed', 'dotted', 'double', 'none']),
};

const PROPERTY_REGEX = /^[a-z][a-z0-9-]*$/;
const FORBIDDEN_INPUT_CHARS = /[{}<>@\\!"']/;
const FORBIDDEN_VALUE_CHARS = /[{}<>@\\!"';]/;
const COLOR_TOKEN_REGEX = /var\(--sb-c-([a-zA-Z0-9-]+)\)/g;

function hasDisallowedControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x09 || code === 0x0a || code === 0x0d) continue;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

function validateValue(property: string, value: string): boolean {
  const validator = CUSTOM_CSS_PROPERTY_VALIDATORS[property];
  if (!validator) return false;
  if (value.length === 0 || value.length > MAX_CUSTOM_CSS_VALUE_LENGTH) return false;
  if (FORBIDDEN_VALUE_CHARS.test(value)) return false;
  if (hasControlChar(value)) return false;
  return validator(value);
}

/**
 * Parses the safe declaration-only CSS subset allowed on a block.
 * Selectors, at-rules, functions (except validated color syntax / color tokens),
 * `!important` and URLs are rejected. Values are trimmed and returned in canonical form.
 */
export function parseCustomCss(input: unknown): CustomCssParseResult {
  if (typeof input !== 'string') {
    return fail('Custom CSS must be a string');
  }
  if (input.length > MAX_CUSTOM_CSS_LENGTH) {
    return fail('Custom CSS exceeds the maximum length');
  }
  if (hasDisallowedControlChars(input)) {
    return fail('Custom CSS contains control characters');
  }
  if (FORBIDDEN_INPUT_CHARS.test(input)) {
    return fail('Custom CSS cannot contain selectors, at-rules, quotes or escapes');
  }
  const normalizedInput = input.replace(/\r\n?/g, '\n');
  const declarations: CustomCssDeclaration[] = [];
  for (const rawDeclaration of normalizedInput.split(';')) {
    const declaration = rawDeclaration.trim();
    if (declaration.length === 0) continue;
    const colonIndex = declaration.indexOf(':');
    if (colonIndex <= 0) {
      return fail('Custom CSS declaration must be "property: value"');
    }
    const property = declaration.slice(0, colonIndex).trim().toLowerCase();
    if (!PROPERTY_REGEX.test(property)) {
      return fail('Custom CSS property name is not valid');
    }
    if (!(property in CUSTOM_CSS_PROPERTY_VALIDATORS)) {
      return fail(`Custom CSS property is not allowed: ${property}`);
    }
    const rawValue = declaration.slice(colonIndex + 1).trim();
    const value = rawValue.replace(/[\t\n\r ]+/g, ' ');
    if (value.includes(':')) {
      return fail('Custom CSS value is not valid');
    }
    if (!validateValue(property, value)) {
      return fail(`Custom CSS value is not allowed for ${property}`);
    }
    declarations.push({ property, value });
  }
  if (declarations.length > MAX_CUSTOM_CSS_DECLARATIONS) {
    return fail('Custom CSS exceeds the maximum number of declarations');
  }
  return { ok: true, declarations };
}

export function serializeCustomCss(declarations: CustomCssDeclaration[]): string {
  return declarations
    .map((declaration) => `${declaration.property}: ${declaration.value};`)
    .join('\n');
}

export function extractCustomCssColorTokens(declarations: CustomCssDeclaration[]): string[] {
  const tokens = new Set<string>();
  for (const declaration of declarations) {
    COLOR_TOKEN_REGEX.lastIndex = 0;
    let match = COLOR_TOKEN_REGEX.exec(declaration.value);
    while (match !== null) {
      const tokenId = match[1];
      if (tokenId) tokens.add(tokenId);
      match = COLOR_TOKEN_REGEX.exec(declaration.value);
    }
  }
  return [...tokens];
}

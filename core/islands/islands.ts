// core/islands/islands.ts
//
// Pure contract for declared published-output islands (ADR-001). Islands are
// consumer-declared scripts (analytics, pixels, consent, etc.) outside the
// editable SavedPage. The static core stays 0 KB JS; the publish gate stays
// strict unless an allowlist is explicitly provided.
import { isSafeHttpsUrl } from '../security/cssValues.js';

export const ISLAND_ID_PATTERN = /^[a-z][a-z0-9_-]{0,63}$/;
export const ISLAND_MARKER_ATTRIBUTE = 'data-venezia-island';
export const DEFAULT_ISLAND_MAX_GZIP_BYTES = 8 * 1024;
export const DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES = 16 * 1024;
export const MAX_ISLANDS_PER_ALLOWLIST = 50;

export type IslandKind = 'first-party' | 'third-party';
export type IslandSource = 'inline' | 'external';
export type IslandConsent = 'analytics' | 'marketing' | 'necessary';

export interface IslandDeclaration {
  id: string;
  name: string;
  kind: IslandKind;
  source: IslandSource;
  src?: string;
  purpose: string;
  consent?: IslandConsent;
  maxGzipBytes?: number;
}

export interface IslandAllowlist {
  version: 1;
  islands: IslandDeclaration[];
  maxInlineGzipBytes?: number;
  maxTotalInlineGzipBytes?: number;
}

export type IslandValidationCode =
  'invalid_island' | 'duplicate_island' | 'invalid_src' | 'invalid_budget';

export class IslandDeclarationError extends Error {
  readonly code: IslandValidationCode;

  constructor(code: IslandValidationCode, message: string) {
    super(message);
    this.name = 'IslandDeclarationError';
    this.code = code;
  }
}

const ISLAND_KINDS: ReadonlySet<string> = new Set(['first-party', 'third-party']);
const ISLAND_SOURCES: ReadonlySet<string> = new Set(['inline', 'external']);
const ISLAND_CONSENTS: ReadonlySet<string> = new Set(['analytics', 'marketing', 'necessary']);
const DECLARATION_KEYS = new Set([
  'id',
  'name',
  'kind',
  'source',
  'src',
  'purpose',
  'consent',
  'maxGzipBytes',
]);
const ALLOWLIST_KEYS = new Set([
  'version',
  'islands',
  'maxInlineGzipBytes',
  'maxTotalInlineGzipBytes',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

function isSafeText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 200 &&
    !hasControlCharacters(value)
  );
}

function isPositiveBudget(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 10_000_000;
}

export function isValidIslandId(id: string): boolean {
  return ISLAND_ID_PATTERN.test(id);
}

export function validateIslandDeclaration(input: unknown): IslandDeclaration {
  if (!isRecord(input)) {
    throw new IslandDeclarationError('invalid_island', 'Island declaration must be an object');
  }
  for (const key of Object.keys(input)) {
    if (!DECLARATION_KEYS.has(key)) {
      throw new IslandDeclarationError('invalid_island', `Unknown island field: ${key}`);
    }
  }
  const id = input['id'];
  if (typeof id !== 'string' || !isValidIslandId(id)) {
    throw new IslandDeclarationError(
      'invalid_island',
      'Island id must match ^[a-z][a-z0-9_-]{0,63}$',
    );
  }
  if (!isSafeText(input['name'])) {
    throw new IslandDeclarationError('invalid_island', `Island "${id}" needs a valid name`);
  }
  if (!isSafeText(input['purpose'])) {
    throw new IslandDeclarationError('invalid_island', `Island "${id}" needs a valid purpose`);
  }
  const kind = input['kind'];
  if (typeof kind !== 'string' || !ISLAND_KINDS.has(kind)) {
    throw new IslandDeclarationError('invalid_island', `Island "${id}" has an invalid kind`);
  }
  const source = input['source'];
  if (typeof source !== 'string' || !ISLAND_SOURCES.has(source)) {
    throw new IslandDeclarationError('invalid_island', `Island "${id}" has an invalid source`);
  }
  const consent = input['consent'];
  if (consent !== undefined && (typeof consent !== 'string' || !ISLAND_CONSENTS.has(consent))) {
    throw new IslandDeclarationError('invalid_island', `Island "${id}" has an invalid consent`);
  }
  const src = input['src'];
  if (source === 'external') {
    if (typeof src !== 'string' || !isSafeHttpsUrl(src)) {
      throw new IslandDeclarationError(
        'invalid_src',
        `External island "${id}" requires an HTTPS src`,
      );
    }
  } else if (src !== undefined) {
    throw new IslandDeclarationError('invalid_src', `Inline island "${id}" must not declare src`);
  }
  const maxGzipBytes = input['maxGzipBytes'];
  if (maxGzipBytes !== undefined && !isPositiveBudget(maxGzipBytes)) {
    throw new IslandDeclarationError(
      'invalid_budget',
      `Island "${id}" maxGzipBytes must be a positive integer`,
    );
  }

  const declaration: IslandDeclaration = {
    id,
    name: input['name'],
    kind: kind as IslandKind,
    source: source as IslandSource,
    purpose: input['purpose'],
  };
  if (typeof src === 'string') declaration.src = src;
  if (typeof consent === 'string') declaration.consent = consent as IslandConsent;
  if (typeof maxGzipBytes === 'number') declaration.maxGzipBytes = maxGzipBytes;
  return declaration;
}

export function parseIslandAllowlist(input: unknown): IslandAllowlist {
  if (!isRecord(input)) {
    throw new IslandDeclarationError('invalid_island', 'Island allowlist must be an object');
  }
  for (const key of Object.keys(input)) {
    if (!ALLOWLIST_KEYS.has(key)) {
      throw new IslandDeclarationError('invalid_island', `Unknown allowlist field: ${key}`);
    }
  }
  if (input['version'] !== 1) {
    throw new IslandDeclarationError('invalid_island', 'Island allowlist version must be 1');
  }
  const rawIslands = input['islands'];
  if (!Array.isArray(rawIslands) || rawIslands.length > MAX_ISLANDS_PER_ALLOWLIST) {
    throw new IslandDeclarationError(
      'invalid_island',
      `Island allowlist needs an islands array (max ${MAX_ISLANDS_PER_ALLOWLIST})`,
    );
  }
  const islands: IslandDeclaration[] = [];
  const seen = new Set<string>();
  for (const raw of rawIslands) {
    const declaration = validateIslandDeclaration(raw);
    if (seen.has(declaration.id)) {
      throw new IslandDeclarationError(
        'duplicate_island',
        `Duplicate island id in allowlist: ${declaration.id}`,
      );
    }
    seen.add(declaration.id);
    islands.push(declaration);
  }

  const maxInlineGzipBytes = input['maxInlineGzipBytes'];
  const maxTotalInlineGzipBytes = input['maxTotalInlineGzipBytes'];
  if (maxInlineGzipBytes !== undefined && !isPositiveBudget(maxInlineGzipBytes)) {
    throw new IslandDeclarationError(
      'invalid_budget',
      'maxInlineGzipBytes must be a positive integer',
    );
  }
  if (maxTotalInlineGzipBytes !== undefined && !isPositiveBudget(maxTotalInlineGzipBytes)) {
    throw new IslandDeclarationError(
      'invalid_budget',
      'maxTotalInlineGzipBytes must be a positive integer',
    );
  }
  const perIsland = maxInlineGzipBytes ?? DEFAULT_ISLAND_MAX_GZIP_BYTES;
  const total = maxTotalInlineGzipBytes ?? DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES;
  if (typeof perIsland === 'number' && typeof total === 'number' && total < perIsland) {
    throw new IslandDeclarationError(
      'invalid_budget',
      'maxTotalInlineGzipBytes cannot be lower than maxInlineGzipBytes',
    );
  }

  const allowlist: IslandAllowlist = { version: 1, islands };
  if (typeof maxInlineGzipBytes === 'number') {
    allowlist.maxInlineGzipBytes = maxInlineGzipBytes;
  }
  if (typeof maxTotalInlineGzipBytes === 'number') {
    allowlist.maxTotalInlineGzipBytes = maxTotalInlineGzipBytes;
  }
  return allowlist;
}

export function effectiveIslandGzipBudget(
  declaration: IslandDeclaration,
  allowlist?: IslandAllowlist,
): number {
  return declaration.maxGzipBytes ?? allowlist?.maxInlineGzipBytes ?? DEFAULT_ISLAND_MAX_GZIP_BYTES;
}

export function effectiveTotalIslandGzipBudget(allowlist?: IslandAllowlist): number {
  return allowlist?.maxTotalInlineGzipBytes ?? DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES;
}

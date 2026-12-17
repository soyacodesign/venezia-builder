// core/islands/islands.test.ts
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ISLAND_MAX_GZIP_BYTES,
  DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES,
  IslandDeclarationError,
  effectiveIslandGzipBudget,
  effectiveTotalIslandGzipBudget,
  isValidIslandId,
  parseIslandAllowlist,
  validateIslandDeclaration,
  type IslandDeclaration,
} from './islands';

const inlineAnalytics: IslandDeclaration = {
  id: 'analytics',
  name: 'Analytics counter',
  kind: 'third-party',
  source: 'inline',
  purpose: 'Count page views',
  consent: 'analytics',
};

const externalPixel: IslandDeclaration = {
  id: 'pixel',
  name: 'Marketing pixel',
  kind: 'third-party',
  source: 'external',
  src: 'https://cdn.example.com/pixel.js',
  purpose: 'Ad attribution',
  consent: 'marketing',
  maxGzipBytes: 4096,
};

describe('core islands contract', () => {
  it('validates ids and normalizes declarations', () => {
    expect(isValidIslandId('analytics')).toBe(true);
    expect(isValidIslandId('pixel_1')).toBe(true);
    expect(isValidIslandId('Bad-ID')).toBe(false);
    expect(isValidIslandId('1st')).toBe(false);

    expect(validateIslandDeclaration(inlineAnalytics)).toEqual(inlineAnalytics);
    expect(validateIslandDeclaration(externalPixel)).toEqual(externalPixel);
  });

  it('rejects invalid declarations and unsafe src values', () => {
    expect(() => validateIslandDeclaration({ ...inlineAnalytics, id: 'Bad' })).toThrow(
      IslandDeclarationError,
    );
    expect(() => validateIslandDeclaration({ ...inlineAnalytics, extra: true })).toThrowError(
      IslandDeclarationError,
    );
    expect(() => validateIslandDeclaration({ ...inlineAnalytics, purpose: '' })).toThrowError(
      IslandDeclarationError,
    );
    expect(() =>
      validateIslandDeclaration({
        ...externalPixel,
        src: 'http://cdn.example.com/pixel.js',
      }),
    ).toThrowError(IslandDeclarationError);
    expect(() => validateIslandDeclaration({ ...externalPixel, src: undefined })).toThrowError(
      IslandDeclarationError,
    );
    expect(() =>
      validateIslandDeclaration({ ...inlineAnalytics, src: 'https://cdn.example.com/x.js' }),
    ).toThrowError(IslandDeclarationError);
    expect(() => validateIslandDeclaration({ ...inlineAnalytics, maxGzipBytes: -1 })).toThrowError(
      IslandDeclarationError,
    );
    expect(() => validateIslandDeclaration({ ...inlineAnalytics, consent: 'other' })).toThrowError(
      IslandDeclarationError,
    );
  });

  it('parses allowlists with duplicate, budget and version checks', () => {
    const allowlist = parseIslandAllowlist({
      version: 1,
      islands: [inlineAnalytics, externalPixel],
      maxInlineGzipBytes: 4096,
      maxTotalInlineGzipBytes: 8192,
    });
    expect(allowlist.islands).toHaveLength(2);
    expect(effectiveIslandGzipBudget(allowlist.islands[0]!, allowlist)).toBe(4096);
    expect(effectiveIslandGzipBudget(allowlist.islands[1]!, allowlist)).toBe(4096);
    expect(effectiveIslandGzipBudget(inlineAnalytics)).toBe(DEFAULT_ISLAND_MAX_GZIP_BYTES);
    expect(effectiveTotalIslandGzipBudget(allowlist)).toBe(8192);
    expect(effectiveTotalIslandGzipBudget()).toBe(DEFAULT_TOTAL_ISLAND_MAX_GZIP_BYTES);

    expect(() => parseIslandAllowlist({ version: 2, islands: [] })).toThrowError(
      IslandDeclarationError,
    );
    expect(() =>
      parseIslandAllowlist({ version: 1, islands: [inlineAnalytics, inlineAnalytics] }),
    ).toThrowError(IslandDeclarationError);
    expect(() =>
      parseIslandAllowlist({
        version: 1,
        islands: [inlineAnalytics],
        maxInlineGzipBytes: 8192,
        maxTotalInlineGzipBytes: 4096,
      }),
    ).toThrowError(IslandDeclarationError);
    expect(() =>
      parseIslandAllowlist({ version: 1, islands: [], maxInlineGzipBytes: 0 }),
    ).toThrowError(IslandDeclarationError);
    expect(() => parseIslandAllowlist({ version: 1, islands: [], unknown: true })).toThrowError(
      IslandDeclarationError,
    );
  });
});

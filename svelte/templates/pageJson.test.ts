import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { PageValidationError } from '../../core/validators/validatePage';
import {
  MAX_PAGE_JSON_BYTES,
  PageJsonTooLargeError,
  exportPageJson,
  importPageJson,
} from './pageJson';

describe('svelte/templates/pageJson', () => {
  it('round-trips a valid page through JSON', () => {
    const page = createDefaultPage(createDefaultSettings());
    const json = exportPageJson(page);
    expect(json).toContain('"schemaVersion": 1');

    const imported = importPageJson(json);
    expect(imported.blocks).toEqual([]);
    expect(imported.seo.title).toBe('');
  });

  it('fails closed for invalid JSON or invalid page data', () => {
    expect(() => importPageJson('{bad')).toThrow();
    expect(() => importPageJson('{"schemaVersion":999}')).toThrow(PageValidationError);
  });

  it('rejects oversized JSON before parsing and accepts the exact byte limit', () => {
    const tooLarge = 'x'.repeat(MAX_PAGE_JSON_BYTES + 1);
    expect(() => importPageJson(tooLarge)).toThrow(PageJsonTooLargeError);
    expect(() => importPageJson(tooLarge)).not.toThrow(SyntaxError);

    const multibyte = 'á'.repeat(MAX_PAGE_JSON_BYTES / 2 + 1);
    expect(multibyte.length).toBeLessThan(MAX_PAGE_JSON_BYTES);
    expect(() => importPageJson(multibyte)).toThrow(PageJsonTooLargeError);

    const json = exportPageJson(createDefaultPage(createDefaultSettings()));
    const baseBytes = new TextEncoder().encode(json).byteLength;
    const exact = ' '.repeat(MAX_PAGE_JSON_BYTES - baseBytes) + json;
    expect(importPageJson(exact).schemaVersion).toBe(1);
  });
});

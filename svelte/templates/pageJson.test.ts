import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { PageValidationError } from '../../core/validators/validatePage';
import { exportPageJson, importPageJson } from './pageJson';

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
});

import { describe, it, expect } from 'vitest';
import { blockTemplates, getBlockTemplate } from './registry';
import { validatePage } from '../../core/validators/validatePage';

describe('svelte/templates/registry', () => {
  it('ships four templates with unique ids', () => {
    expect(blockTemplates).toHaveLength(4);
    expect(new Set(blockTemplates.map((template) => template.id)).size).toBe(4);
  });

  it('validates every template against the current schema', () => {
    for (const template of blockTemplates) {
      expect(() => validatePage(template.page), template.id).not.toThrow();
    }
  });

  it('resolves templates by id', () => {
    expect(getBlockTemplate('crossfit_box')?.nameKey).toBe('templates.crossfit_box.name');
    expect(getBlockTemplate('missing')).toBeUndefined();
  });
});

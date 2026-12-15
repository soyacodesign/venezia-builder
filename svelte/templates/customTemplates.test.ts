// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { deleteCustomTemplate, loadCustomTemplates, saveCustomTemplate } from './customTemplates';

describe('svelte/templates/customTemplates', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves, loads and deletes custom templates', () => {
    const page = createDefaultPage(createDefaultSettings());
    const saved = saveCustomTemplate('My landing', page, 'test-templates');

    expect(saved).not.toBeNull();
    expect(saved?.name).toBe('My landing');
    expect(saved?.category).toBe('custom');

    const loaded = loadCustomTemplates('test-templates');
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.id).toBe(saved?.id);

    expect(deleteCustomTemplate(saved!.id, 'test-templates')).toBe(true);
    expect(loadCustomTemplates('test-templates')).toEqual([]);
  });

  it('rejects empty names and returns an empty list for corrupt storage', () => {
    const page = createDefaultPage(createDefaultSettings());
    expect(saveCustomTemplate('   ', page, 'test-templates')).toBeNull();

    localStorage.setItem('test-templates', '{bad json');
    expect(loadCustomTemplates('test-templates')).toEqual([]);
  });
});

import { describe, it, expect } from 'vitest';
import { createDefaultPage } from '../page/defaultPage';
import { createDefaultSettings } from '../page/defaultSettings';
import type { SavedPage } from '../types/page';
import type { Block } from '../types/block';
import { diffPageVersions, valuesEqual } from './pageDiff';

function pageWith(blocks: Block[]): SavedPage {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks = blocks;
  return page;
}

describe('core/history/pageDiff', () => {
  it('reports no changes for identical pages', () => {
    const page = pageWith([{ id: 'hero_1', type: 'hero', content: { title: 'Hello' } }]);

    const diff = diffPageVersions(page, structuredClone(page));

    expect(diff.hasChanges).toBe(false);
    expect(diff.blocks).toEqual([]);
    expect(diff.added).toBe(0);
    expect(diff.removed).toBe(0);
    expect(diff.modified).toBe(0);
    expect(diff.moved).toBe(0);
    expect(diff.seoChanged).toBe(false);
    expect(diff.settingsChanged).toBe(false);
  });

  it('detects added, removed and modified blocks with changed content fields', () => {
    const base = pageWith([
      {
        id: 'hero_1',
        type: 'hero',
        content: { title: 'Old title', subtitle: 'Same subtitle' },
      },
      { id: 'text_1', type: 'text', content: { text: 'Unchanged' } },
      { id: 'heading_1', type: 'heading', content: { text: 'Removed heading' } },
    ]);
    const current = pageWith([
      {
        id: 'hero_1',
        type: 'hero',
        content: { title: 'New title', subtitle: 'Same subtitle' },
      },
      { id: 'text_1', type: 'text', content: { text: 'Unchanged' } },
      { id: 'button_1', type: 'button', content: { label: 'Added button' } },
    ]);

    const diff = diffPageVersions(base, current);

    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
    expect(diff.modified).toBe(1);
    expect(diff.moved).toBe(0);
    expect(diff.blocks).toEqual([
      {
        id: 'hero_1',
        type: 'hero',
        kind: 'modified',
        areas: ['content'],
        contentFields: ['title'],
      },
      {
        id: 'button_1',
        type: 'button',
        kind: 'added',
        areas: [],
        contentFields: [],
      },
      {
        id: 'heading_1',
        type: 'heading',
        kind: 'removed',
        areas: [],
        contentFields: [],
      },
    ]);
  });

  it('detects style, responsive, advanced and type changes', () => {
    const base = pageWith([
      {
        id: 'text_1',
        type: 'text',
        content: { text: 'Hello' },
        styles: { color: { source: 'custom', value: '#111111' } },
        responsive: { mobile: { opacity: 0.8 } },
        advanced: { anchorId: 'intro' },
      },
    ]);
    const current = pageWith([
      {
        id: 'text_1',
        type: 'heading',
        content: { text: 'Hello' },
        styles: { color: { source: 'custom', value: '#222222' } },
        responsive: { mobile: { opacity: 0.5 } },
        advanced: { anchorId: 'welcome' },
      },
    ]);

    const diff = diffPageVersions(base, current);

    expect(diff.modified).toBe(1);
    expect(diff.blocks[0]).toEqual({
      id: 'text_1',
      type: 'heading',
      kind: 'modified',
      areas: ['type', 'styles', 'responsive', 'advanced'],
      contentFields: [],
    });
  });

  it('marks reordered common blocks as moved without flagging added blocks', () => {
    const first = { id: 'a', type: 'text', content: { text: 'A' } };
    const second = { id: 'b', type: 'text', content: { text: 'B' } };
    const third = { id: 'c', type: 'text', content: { text: 'C' } };
    const base = pageWith([first, second, third]);
    const current = pageWith([second, first, third]);

    const diff = diffPageVersions(base, current);

    expect(diff.moved).toBe(2);
    expect(diff.modified).toBe(0);
    expect(diff.blocks).toEqual([
      {
        id: 'b',
        type: 'text',
        kind: 'moved',
        areas: ['order'],
        contentFields: [],
      },
      {
        id: 'a',
        type: 'text',
        kind: 'moved',
        areas: ['order'],
        contentFields: [],
      },
    ]);

    const prefixed = pageWith([
      { id: 'new', type: 'text', content: { text: 'New' } },
      first,
      second,
      third,
    ]);
    const prefixedDiff = diffPageVersions(base, prefixed);
    expect(prefixedDiff.added).toBe(1);
    expect(prefixedDiff.moved).toBe(0);
  });

  it('diffs nested container children', () => {
    const base = pageWith([
      {
        id: 'container_1',
        type: 'container',
        content: {},
        children: [{ id: 'child_1', type: 'text', content: { text: 'Old child' } }],
      },
    ]);
    const current = pageWith([
      {
        id: 'container_1',
        type: 'container',
        content: {},
        children: [
          { id: 'child_1', type: 'text', content: { text: 'New child' } },
          { id: 'child_2', type: 'text', content: { text: 'Second child' } },
        ],
      },
    ]);

    const diff = diffPageVersions(base, current);

    expect(diff.blocks).toEqual([
      {
        id: 'child_1',
        type: 'text',
        kind: 'modified',
        areas: ['content'],
        contentFields: ['text'],
      },
      {
        id: 'child_2',
        type: 'text',
        kind: 'added',
        areas: [],
        contentFields: [],
      },
    ]);
  });

  it('flags SEO and site settings changes without block changes', () => {
    const base = pageWith([]);
    const current = structuredClone(base);
    current.seo.title = 'Updated SEO title';
    current.globalSettings.layout.containerWidth = 1100;

    const diff = diffPageVersions(base, current);

    expect(diff.blocks).toEqual([]);
    expect(diff.seoChanged).toBe(true);
    expect(diff.settingsChanged).toBe(true);
    expect(diff.hasChanges).toBe(true);
  });

  it('treats missing keys and explicit undefined values as equal', () => {
    expect(valuesEqual({ title: 'Hello' }, { title: 'Hello', subtitle: undefined })).toBe(true);
    expect(valuesEqual([1, 2], [1, 2, undefined])).toBe(false);
    expect(valuesEqual({ a: 1 }, { a: 2 })).toBe(false);
  });
});

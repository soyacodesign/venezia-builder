// svelte/stores/editorStore.test.ts
import { describe, it, expect, vi } from 'vitest';
import { EditorStore } from './editorStore.svelte';
import type { StorageAdapter } from '../../core/storage/adapter';
import type { PageVersionInfo, VersionedStorageAdapter } from '../../core/storage/versionedAdapter';
import type { SavedPage, ValidatedPage } from '../../core/types/page';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { createDefaultPage } from '../../core/page/defaultPage';
import { validatePage } from '../../core/validators/validatePage';
import { blockRegistry } from '../../core/blocks/registry';
import { LocalPageRepository } from '../../adapters/localPageRepository';
import type { StorageLike } from '../../adapters/localStorageAdapter';

class MockPageStorage implements StorageLike {
  private store: Map<string, string> = new Map();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

class MockStorageAdapter implements StorageAdapter {
  saved: ValidatedPage | null = null;
  loadData: SavedPage | null = null;
  shouldFail = false;

  async load(): Promise<SavedPage | null> {
    if (this.shouldFail) throw new Error('Load failed');
    return this.loadData;
  }

  async save(validated: ValidatedPage): Promise<void> {
    if (this.shouldFail) throw new Error('Save failed');
    this.saved = validated;
  }
}

class MockVersionedAdapter extends MockStorageAdapter implements VersionedStorageAdapter {
  draft: SavedPage | null = null;
  published: ValidatedPage | null = null;
  versionPage: SavedPage | null = null;
  versionList: PageVersionInfo[] = [];

  async loadDraft(): Promise<SavedPage | null> {
    return this.draft;
  }

  async saveDraft(validated: ValidatedPage): Promise<void> {
    if (this.shouldFail) throw new Error('Draft failed');
    this.draft = validated;
  }

  async publish(validated: ValidatedPage): Promise<void> {
    if (this.shouldFail) throw new Error('Publish failed');
    this.published = validated;
    this.versionList = [{ id: 'v1', createdAt: '2026-12-14T10:00:00.000Z', status: 'published' }];
  }

  async listVersions(): Promise<PageVersionInfo[]> {
    return this.versionList;
  }

  async loadVersion(id: string): Promise<SavedPage | null> {
    return id === 'v1' ? this.versionPage : null;
  }

  async deleteVersion(id: string): Promise<void> {
    this.versionList = this.versionList.filter((version) => version.id !== id);
  }

  async renameVersion(id: string, label: string): Promise<void> {
    if (this.shouldFail) throw new Error('Rename failed');
    this.versionList = this.versionList.map((version) => {
      if (version.id !== id) return version;
      const next = { ...version };
      const trimmed = label.trim();
      if (trimmed) next.label = trimmed;
      else delete next.label;
      return next;
    });
  }
}

describe('svelte/stores/editorStore', () => {
  it('initializes with default page and default global settings', () => {
    const store = new EditorStore();
    expect(store.settings.colors.length).toBeGreaterThan(0);
    expect(store.blocks).toEqual([]);
    expect(store.isDirty).toBe(false);
  });

  it('computes globalCss dynamically from settings', () => {
    const store = new EditorStore();
    expect(store.globalCss).toContain(':root');
    expect(store.globalCss).toContain('--sb-c-primary');
  });

  it('computes previewCss scoped to the editor canvas with global tokens and block overrides', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.updateBlockStyles(block.id, {
      backgroundColor: { source: 'custom', value: '#ff0000' },
    });

    const css = store.previewCss;
    expect(css).toContain('.canvas-container {');
    expect(css).toContain('--sb-c-primary');
    expect(css).toContain('.canvas-container h1 {');
    expect(css).not.toContain(':root {');
    expect(css).not.toContain('\nbody {');
    expect(css).toContain(`.sb-${block.id}`);
    expect(css).toContain('background-color: #ff0000;');
  });

  it('updates block custom CSS and includes validated rules in preview CSS', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.updateBlockCustomCss(block.id, 'letter-spacing: 0.05em;\ncolor: var(--sb-c-primary);');
    expect(store.blocks.find((entry) => entry.id === block.id)?.customCss).toBe(
      'letter-spacing: 0.05em;\ncolor: var(--sb-c-primary);',
    );
    expect(store.previewCss).toContain(
      `.sb-${block.id} {\n  letter-spacing: 0.05em;\n  color: var(--sb-c-primary);\n}`,
    );
    store.updateBlockCustomCss(block.id, 'position: fixed;');
    expect(store.previewCss).not.toContain('position: fixed');
    store.updateBlockCustomCss(block.id, '   ');
    expect(store.blocks.find((entry) => entry.id === block.id)?.customCss).toBeUndefined();
  });

  it('updates settings and flags isDirty', () => {
    const store = new EditorStore();
    const newSettings = createDefaultSettings();
    newSettings.borderRadius = '8px';
    store.updateSettings(newSettings);

    expect(store.settings.borderRadius).toBe('8px');
    expect(store.isDirty).toBe(true);
    expect(store.globalCss).toContain('--sb-border-radius: 8px;');
  });

  it('saves successfully through StorageAdapter with validation (I3/I4)', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();

    const success = await store.save(adapter);
    expect(success).toBe(true);
    expect(adapter.saved).not.toBeNull();
    expect(store.isDirty).toBe(false);
    expect(store.lastError).toBeNull();
  });

  it('extracts SEO and JSON-LD from blocks on save', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();
    const hero = store.addBlock('hero');
    store.updateBlockContent(hero.id, {
      title: 'SEO Hero',
      subtitle: 'SEO Description',
    });
    store.addBlock('faq');

    const success = await store.save(adapter);

    expect(success).toBe(true);
    expect(adapter.saved?.seo.title).toBe('SEO Hero');
    expect(adapter.saved?.seo.description).toBe('SEO Description');
    expect(adapter.saved?.seo.jsonLd.length).toBeGreaterThan(0);
    expect(adapter.saved?.seo.jsonLd[0]?.['@context']).toBe('https://schema.org');
    expect(store.currentPage.seo.title).toBe('SEO Hero');
  });

  it('fails closed when saving corrupted or invalid data without throwing unhandled exceptions', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();
    // Inject invalid breakpoint
    store.currentPage.globalSettings.layout.breakpoints = { tablet: 400, mobile: 600 };

    const success = await store.save(adapter);
    expect(success).toBe(false);
    expect(adapter.saved).toBeNull();
    expect(store.lastError).toBeDefined();
  });

  it('exposes block validation issues and clears them on the next edit', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();
    const hero = store.addBlock('hero');
    store.updateBlockContent(hero.id, { headingLevel: 1, ctaUrl: 'javascript:alert(1)' });

    const success = await store.save(adapter);

    expect(success).toBe(false);
    expect(store.validationIssues.length).toBeGreaterThan(0);
    expect(store.validationIssues.some((issue) => issue.code === 'invalid_scheme')).toBe(true);
    expect(store.validationIssues.some((issue) => issue.path.includes('ctaUrl'))).toBe(true);

    store.updateBlockContent(hero.id, { title: 'Fixed' });
    expect(store.validationIssues).toEqual([]);
  });

  it('loads valid page from StorageAdapter', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();
    const page = createDefaultPage(createDefaultSettings());
    adapter.loadData = page;

    const success = await store.load(adapter);
    expect(success).toBe(true);
    expect(store.currentPage).toEqual(page);
    expect(store.isDirty).toBe(false);
  });

  it('handles load failure safely and records error message', async () => {
    const store = new EditorStore();
    const adapter = new MockStorageAdapter();
    adapter.shouldFail = true;

    const success = await store.load(adapter);
    expect(success).toBe(false);
    expect(store.lastError).toBe('Load failed');
  });

  it('manages blocks lifecycle: add, select, update, move, remove and reorder', () => {
    const store = new EditorStore();
    expect(store.blocks.length).toBe(0);

    const block1 = store.addBlock('hero');
    expect(store.blocks.length).toBe(1);
    expect(store.selectedBlockId).toBe(block1.id);
    expect(store.selectedBlock?.type).toBe('hero');
    expect(store.isDirty).toBe(true);

    const block2 = store.addBlock('features');
    expect(store.blocks.length).toBe(2);
    expect(store.selectedBlockId).toBe(block2.id);

    // Update block content
    store.updateBlockContent(block1.id, { title: 'New Hero Title' });
    expect(store.blocks[0]?.content.title).toBe('New Hero Title');

    // Move blocks
    store.moveBlocks(0, 1);
    expect(store.blocks[0]?.id).toBe(block2.id);
    expect(store.blocks[1]?.id).toBe(block1.id);

    // Remove block
    store.removeBlock(block2.id);
    expect(store.blocks.length).toBe(1);
    expect(store.selectedBlockId).toBeNull();

    // Reorder
    store.reorderBlocks([]);
    expect(store.blocks.length).toBe(0);
  });

  it('previewReorderBlocks updates order without committing a snapshot', () => {
    const store = new EditorStore();
    const first = store.addBlock('hero');
    const second = store.addBlock('features');

    store.previewReorderBlocks([second, first]);

    expect(store.blocks[0]?.id).toBe(second.id);
    expect(store.blocks[1]?.id).toBe(first.id);

    store.reorderBlocks([second, first]);
    expect(store.blocks[0]?.id).toBe(second.id);
  });

  it('supports undo and redo stack transitions', () => {
    const store = new EditorStore();
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(false);

    // Snapshot 1
    const block1 = store.addBlock('hero');
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(false);
    expect(store.blocks.length).toBe(1);

    // Snapshot 2
    store.addBlock('features');
    expect(store.blocks.length).toBe(2);

    // Undo to Snapshot 1
    expect(store.undo()).toBe(true);
    expect(store.blocks.length).toBe(1);
    expect(store.blocks[0]?.id).toBe(block1.id);
    expect(store.canRedo).toBe(true);

    // Undo to Snapshot 0 (empty)
    expect(store.undo()).toBe(true);
    expect(store.blocks.length).toBe(0);
    expect(store.canUndo).toBe(false);

    // Redo to Snapshot 1
    expect(store.redo()).toBe(true);
    expect(store.blocks.length).toBe(1);

    // Redo to Snapshot 2
    expect(store.redo()).toBe(true);
    expect(store.blocks.length).toBe(2);
    expect(store.canRedo).toBe(false);

    // Branching history
    expect(store.undo()).toBe(true);
    expect(store.blocks.length).toBe(1);
    store.addBlock('faq');
    expect(store.blocks.length).toBe(2);
    expect(store.blocks[1]?.type).toBe('faq');
    expect(store.canRedo).toBe(false);
  });

  it('routes style edits to the active device', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');

    store.setDevice('tablet');
    store.updateBlockStyles(block.id, {
      padding: { top: '1rem', right: '1rem', bottom: '1rem', left: '1rem' },
    });
    expect(store.blocks[0]?.styles?.padding).toBeUndefined();
    expect(store.blocks[0]?.responsive?.tablet?.padding).toEqual({
      top: '1rem',
      right: '1rem',
      bottom: '1rem',
      left: '1rem',
    });

    store.setDevice('desktop');
    store.updateBlockStyles(block.id, { color: { source: 'custom', value: '#111111' } });
    expect(store.blocks[0]?.styles?.color).toEqual({ source: 'custom', value: '#111111' });
    expect(store.effectiveStyles(store.blocks[0]!).color).toEqual({
      source: 'custom',
      value: '#111111',
    });
  });

  it('moves blocks between root and containers', () => {
    const store = new EditorStore();
    const hero = store.addBlock('hero');
    const container = store.addBlock('container');

    expect(store.moveBlock(hero.id, container.id, 0)).toBe(true);
    expect(store.blocks).toHaveLength(1);
    expect(store.blocks[0]?.children?.map((block) => block.id)).toEqual([hero.id]);

    expect(store.moveBlock(hero.id, null, 0)).toBe(true);
    expect(store.blocks).toHaveLength(2);
    expect(store.blocks.find((block) => block.id === container.id)?.children).toEqual([]);
    expect(store.blocks[0]?.id).toBe(hero.id);
  });

  it('rejects moving a container into itself, a descendant or beyond depth 5', () => {
    const store = new EditorStore();
    const outer = store.addBlock('container');
    const inner = store.addBlock('container', outer.id);
    const leaf = store.addBlock('text', inner.id);

    expect(store.moveBlock(outer.id, inner.id, 0)).toBe(false);
    expect(store.moveBlock(outer.id, leaf.id, 0)).toBe(false);

    const other = store.addBlock('container');
    const chain = [other];
    for (let index = 0; index < 4; index += 1) {
      chain.push(store.addBlock('container', chain[index]!.id));
    }
    // Outer subtree has height 3; a parent at depth 4 gives target depth 5 and exceeds depth 5.
    expect(store.moveBlock(outer.id, chain[4]!.id, 0)).toBe(false);
  });

  it('adds, selects, updates and removes nested blocks', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    const child = store.addBlock('hero', container.id);

    expect(store.blocks).toHaveLength(1);
    expect(store.blocks[0]?.children?.map((block) => block.id)).toEqual([child.id]);
    expect(store.selectedBlock?.id).toBe(child.id);

    store.updateBlockContent(child.id, { title: 'Nested' });
    expect(store.blocks[0]?.children?.[0]?.content.title).toBe('Nested');

    store.removeBlock(child.id);
    expect(store.blocks[0]?.children).toEqual([]);
    expect(store.selectedBlock).toBeNull();

    store.addBlock('hero', container.id);
    store.removeBlock(container.id);
    expect(store.blocks).toEqual([]);
    expect(store.selectedBlock).toBeNull();
  });

  it('groups consecutive content edits into one undo step', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');

    store.updateBlockContent(block.id, { title: 'H' });
    store.updateBlockContent(block.id, { title: 'He' });
    store.updateBlockContent(block.id, { title: 'Hello' });

    expect(store.undo()).toBe(true);
    expect(store.blocks[0]?.content.title).toBe('Build Beautiful High-Performance Pages');

    expect(store.redo()).toBe(true);
    expect(store.blocks[0]?.content.title).toBe('Hello');
  });

  it('starts a new history step after flushHistory (blur)', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');

    store.updateBlockContent(block.id, { title: 'One' });
    store.flushHistory();
    store.updateBlockContent(block.id, { title: 'Two' });

    expect(store.undo()).toBe(true);
    expect(store.blocks[0]?.content.title).toBe('One');
  });

  it('starts a new history step after the grouping window expires', () => {
    vi.useFakeTimers();
    try {
      const store = new EditorStore();
      const block = store.addBlock('hero');

      store.updateBlockContent(block.id, { title: 'One' });
      vi.advanceTimersByTime(800);
      store.updateBlockContent(block.id, { title: 'Two' });

      expect(store.undo()).toBe(true);
      expect(store.blocks[0]?.content.title).toBe('One');
    } finally {
      vi.useRealTimers();
    }
  });

  it('saves drafts without publishing and clears dirty state', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();
    const hero = store.addBlock('hero');

    const success = await store.saveDraft(adapter);

    expect(success).toBe(true);
    expect(adapter.draft?.blocks[0]?.id).toBe(hero.id);
    expect(adapter.published).toBeNull();
    expect(store.isDirty).toBe(false);
    expect(store.lastAutosavedAt).not.toBeNull();
  });

  it('adds a child container inside a container and rejects missing or deep parents', () => {
    const store = new EditorStore();
    const root = store.addBlock('container');
    const child = store.addChildContainer(root.id);

    expect(child?.type).toBe('container');
    expect(store.blocks[0]?.children?.[0]?.id).toBe(child?.id);
    expect(store.selectedBlockId).toBe(child?.id);
    expect(store.addChildContainer('missing')).toBeNull();

    const leaf = store.addBlock('text', root.id);
    expect(store.addChildContainer(leaf.id)).toBeNull();

    let deepest = child!;
    for (let index = 0; index < 5; index += 1) {
      const next = store.addBlock('container', deepest.id);
      deepest = next;
    }
    expect(store.addChildContainer(deepest.id)).toBeNull();
  });

  it('applies a structure preset to an empty container in one undo step', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');

    const firstColumn = store.applyContainerPreset(container.id, [33.333333, 66.666667]);

    expect(firstColumn).not.toBeNull();
    const updated = store.blocks.find((block) => block.id === container.id);
    expect(updated?.content).toMatchObject({
      direction: 'row',
      width: '100%',
      gapRow: '0px',
      gapColumn: '0px',
    });
    expect(updated?.children?.map((child) => child.content.width)).toEqual([
      '33.333333%',
      '66.666667%',
    ]);
    expect(updated?.children?.every((child) => child.type === 'container')).toBe(true);
    expect(store.selectedBlockId).toBe(firstColumn?.id);

    expect(store.undo()).toBe(true);
    expect(store.blocks[0]?.children ?? []).toHaveLength(0);
    expect(store.blocks[0]?.content.direction).not.toBe('row');
  });

  it('rejects container presets for non-empty containers, invalid widths and depth limits', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    expect(store.applyContainerPreset('missing', [50, 50])).toBeNull();
    expect(store.applyContainerPreset(container.id, [60, 60])).toBeNull();

    store.addBlock('text', container.id);
    expect(store.applyContainerPreset(container.id, [50, 50])).toBeNull();

    const root = store.addBlock('container');
    let deepest = root;
    for (let index = 0; index < 5; index += 1) {
      const child = store.addBlock('container', deepest.id);
      deepest = child;
    }
    expect(store.applyContainerPreset(deepest.id, [50, 50])).toBeNull();
  });

  it('includes container layout and editor flex rules in previewCss', () => {
    const store = new EditorStore();
    const row = store.addBlock('container');
    store.applyContainerPreset(row.id, [50, 50]);

    const css = store.previewCss;
    expect(css).toContain(`.builder-block[data-block-id="${row.id}"]`);
    expect(css).toContain(`.sb-${row.id} > .sb-container-inner`);
    expect(css).toContain('flex-direction: row;');
    expect(css).toContain('gap: 0px 0px;');
    expect(css).toContain('flex: 1 1 0;');
    expect(css).toContain('flex: 0 1 auto;');
  });

  it('publishes and loads the persistent version list', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();
    store.addBlock('hero');

    expect(await store.publish(adapter)).toBe(true);
    expect(adapter.published).not.toBeNull();
    expect(store.isDirty).toBe(false);

    await store.loadVersions(adapter);
    expect(store.versions).toHaveLength(1);
    expect(store.versions[0]?.status).toBe('published');
  });

  it('restores a version and opens a saved draft', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();
    const page = createDefaultPage(createDefaultSettings());
    page.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
    });
    adapter.versionPage = page;
    adapter.draft = page;

    expect(await store.restoreVersion(adapter, 'v1')).toBe(true);
    expect(store.blocks[0]?.type).toBe('hero');

    store.removeBlock(store.blocks[0]!.id);
    expect(await store.loadDraft(adapter)).toBe(true);
    expect(store.blocks).toHaveLength(1);
  });

  it('compares a version with the current page without mutating editor state', async () => {
    const adapter = new MockVersionedAdapter();
    const versionPage = createDefaultPage(createDefaultSettings());
    versionPage.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
    });
    adapter.versionPage = versionPage;

    const currentPage = structuredClone(versionPage);
    currentPage.blocks[0]!.content.title = 'Changed title';
    currentPage.blocks.push({
      id: 'text_1',
      type: 'text',
      content: { text: 'Added paragraph' },
    });
    const store = new EditorStore(currentPage);
    const before = structuredClone(store.currentPage);

    const diff = await store.compareVersion(adapter, 'v1');

    expect(diff).not.toBeNull();
    expect(diff?.modified).toBe(1);
    expect(diff?.added).toBe(1);
    expect(diff?.blocks[0]?.contentFields).toEqual(['title']);
    expect(diff?.blocks[1]?.kind).toBe('added');
    expect(store.currentPage).toEqual(before);
    expect(store.isDirty).toBe(false);
  });

  it('returns null when comparing a missing version', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();

    await expect(store.compareVersion(adapter, 'missing')).resolves.toBeNull();
  });

  it('deletes a published version and refreshes the version list', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();
    adapter.versionList = [
      { id: 'v1', createdAt: '2026-12-15T10:00:00.000Z', status: 'published' },
    ];

    await store.loadVersions(adapter);
    expect(store.versions).toHaveLength(1);

    expect(await store.deleteVersion(adapter, 'v1')).toBe(true);
    expect(store.versions).toEqual([]);
  });

  it('renames a published version and refreshes the version list', async () => {
    const store = new EditorStore();
    const adapter = new MockVersionedAdapter();
    adapter.versionList = [
      { id: 'v1', createdAt: '2026-12-15T10:00:00.000Z', status: 'published' },
    ];

    expect(await store.renameVersion(adapter, 'v1', '  Launch  ')).toBe(true);
    expect(store.versions[0]?.label).toBe('Launch');

    adapter.shouldFail = true;
    expect(await store.renameVersion(adapter, 'v1', 'Broken')).toBe(false);
    expect(store.lastError).toContain('Rename failed');
  });

  it('applies a template and keeps an undo step', () => {
    const store = new EditorStore();
    const page = createDefaultPage(createDefaultSettings());
    page.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(blockRegistry.hero!.defaults),
    });

    expect(store.applyTemplate(page)).toBe(true);
    expect(store.blocks).toHaveLength(1);
    expect(store.isDirty).toBe(true);

    expect(store.undo()).toBe(true);
    expect(store.blocks).toHaveLength(0);
  });

  it('inserts blocks at an explicit index at the root and inside containers', () => {
    const store = new EditorStore();
    const first = store.addBlock('hero');
    const third = store.addBlock('text');

    const inserted = store.addBlock('heading', null, 1);
    expect(store.blocks.map((block) => block.id)).toEqual([first.id, inserted.id, third.id]);

    const container = store.addBlock('container');
    const childA = store.addBlock('text', container.id);
    const childB = store.addBlock('heading', container.id);
    const childInserted = store.addBlock('button', container.id, 1);

    expect(
      store.blocks.find((block) => block.id === container.id)?.children?.map((block) => block.id),
    ).toEqual([childA.id, childInserted.id, childB.id]);
  });

  it('duplicates a block after the original with new ids and undo', () => {
    const store = new EditorStore();
    const hero = store.addBlock('hero');

    const copy = store.duplicateBlock(hero.id);

    expect(copy).not.toBeNull();
    expect(copy!.id).not.toBe(hero.id);
    expect(store.blocks.map((block) => block.id)).toEqual([hero.id, copy!.id]);
    expect(store.selectedBlockId).toBe(copy!.id);

    expect(store.undo()).toBe(true);
    expect(store.blocks.map((block) => block.id)).toEqual([hero.id]);
  });

  it('duplicates a container and regenerates descendant ids', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    const child = store.addBlock('hero', container.id);

    const copy = store.duplicateBlock(container.id);

    expect(copy?.children).toHaveLength(1);
    expect(copy?.children?.[0]?.id).not.toBe(child.id);
    expect(store.blocks).toHaveLength(2);
  });

  it('rejects duplicating when siblings or total page limits are exceeded', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    let lastChild = container;
    for (let index = 0; index < 50; index += 1) {
      lastChild = store.addBlock('text', container.id);
    }
    expect(store.duplicateBlock(lastChild.id)).toBeNull();

    const blocks = Array.from({ length: 4 }, (_, containerIndex) => ({
      id: `container_${containerIndex}`,
      type: 'container',
      content: {},
      children: Array.from({ length: 49 }, (_, childIndex) => ({
        id: `child_${containerIndex}_${childIndex}`,
        type: 'text',
        content: {},
      })),
    }));
    store.setBlocks(blocks);
    expect(store.duplicateBlock('container_0')).toBeNull();
  });

  it('moves blocks up and down at the root and inside containers', () => {
    const store = new EditorStore();
    const first = store.addBlock('hero');
    const second = store.addBlock('text');

    expect(store.moveBlockUp(first.id)).toBe(false);
    expect(store.moveBlockDown(first.id)).toBe(true);
    expect(store.blocks.map((block) => block.id)).toEqual([second.id, first.id]);
    expect(store.moveBlockUp(first.id)).toBe(true);
    expect(store.blocks.map((block) => block.id)).toEqual([first.id, second.id]);
    expect(store.moveBlockDown(second.id)).toBe(false);

    const container = store.addBlock('container');
    const childA = store.addBlock('text', container.id);
    const childB = store.addBlock('heading', container.id);
    expect(store.moveBlockDown(childA.id)).toBe(true);
    const updatedContainer = store.blocks.find((block) => block.id === container.id);
    expect(updatedContainer?.children?.map((block) => block.id)).toEqual([childB.id, childA.id]);
    expect(store.moveBlockDown(childA.id)).toBe(false);
    expect(store.undo()).toBe(true);
    expect(
      store.blocks.find((block) => block.id === container.id)?.children?.map((block) => block.id),
    ).toEqual([childA.id, childB.id]);
  });

  it('updates SEO fields and clears optional empty values', () => {
    const store = new EditorStore();

    store.updateSeo({
      title: 'Title',
      description: 'Description',
      canonical: 'https://example.com/page',
      language: 'es',
      og: {
        title: 'Social',
        description: 'Social description',
        image: 'https://example.com/social.jpg',
      },
    });

    expect(store.currentPage.seo.title).toBe('Title');
    expect(store.currentPage.seo.og.image).toBe('https://example.com/social.jpg');

    store.updateSeo({
      canonical: '',
      language: '',
      og: { title: 'Social', description: 'Social description', image: '' },
    });

    expect(store.currentPage.seo.canonical).toBeUndefined();
    expect(store.currentPage.seo.language).toBeUndefined();
    expect(store.currentPage.seo.og.image).toBeUndefined();
  });

  it('updates hover styles and emits editor hover preview CSS', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');

    store.updateBlockHoverStyles(block.id, {
      color: { source: 'custom', value: '#ff0000' },
      opacity: 0.5,
    });

    expect(store.selectedBlock?.styles?.hover?.color).toEqual({
      source: 'custom',
      value: '#ff0000',
    });
    expect(store.selectedBlock?.styles?.color).toBeUndefined();
    expect(store.previewCss).toContain(
      `.builder-block[data-block-id="${block.id}"]:hover .sb-${block.id}`,
    );

    store.updateBlockHoverStyles(block.id, { opacity: undefined });
    expect(store.selectedBlock?.styles?.hover?.opacity).toBeUndefined();
  });

  it('writes hover styles per device and previews responsive hover CSS', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');

    store.updateBlockHoverStyles(block.id, { opacity: 0.8 });
    store.setDevice('tablet');
    store.updateBlockHoverStyles(block.id, {
      opacity: 0.6,
      color: { source: 'custom', value: '#ff0000' },
    });

    expect(store.selectedBlock?.styles?.hover).toEqual({ opacity: 0.8 });
    expect(store.selectedBlock?.responsive?.tablet?.hover).toEqual({
      opacity: 0.6,
      color: { source: 'custom', value: '#ff0000' },
    });
    expect(store.effectiveHoverStyles(store.selectedBlock!)).toEqual({
      opacity: 0.6,
      color: { source: 'custom', value: '#ff0000' },
    });

    store.setDevice('mobile');
    expect(store.effectiveHoverStyles(store.selectedBlock!)).toEqual({
      opacity: 0.6,
      color: { source: 'custom', value: '#ff0000' },
    });
    store.updateBlockHoverStyles(block.id, { opacity: 0.4 });
    expect(store.selectedBlock?.responsive?.mobile?.hover).toEqual({ opacity: 0.4 });
    expect(store.effectiveHoverStyles(store.selectedBlock!)).toEqual({
      opacity: 0.4,
      color: { source: 'custom', value: '#ff0000' },
    });

    expect(store.previewCss).toContain('@media (hover: hover) and (max-width: 768px)');
    expect(store.previewCss).toContain('@media (hover: hover) and (max-width: 480px)');
    expect(store.previewCss).toContain(
      `.builder-block[data-block-id="${block.id}"]:hover .sb-${block.id}`,
    );

    store.setDevice('desktop');
    expect(store.effectiveHoverStyles(store.selectedBlock!)).toEqual({ opacity: 0.8 });
  });

  it('initializes an empty repository and creates pages with metadata', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_pages',
    });
    const store = new EditorStore();

    expect(await store.initializeRepository(repository)).toBe(true);
    expect(store.currentPageId).toBeNull();
    expect(store.pageSettings).toBeNull();
    expect(store.pages).toEqual([]);

    const created = await store.createRepositoryPage(repository, {
      slug: 'home',
      title: 'Home',
      description: 'Pagina principal',
    });

    expect(created).toBe(true);
    expect(store.currentPageId).toMatch(/^page-[A-Za-z0-9-]+$/);
    expect(store.pageSettings).toMatchObject({
      slug: 'home',
      title: 'Home',
      description: 'Pagina principal',
      status: 'draft',
    });
    expect(store.pages).toHaveLength(1);
    expect(store.pages[0]).toMatchObject({ id: store.currentPageId, blockCount: 0 });
    expect(store.currentPage.seo.title).toBe('Home');
    expect(store.currentPage.seo.description).toBe('Pagina principal');
    expect(store.isDirty).toBe(false);
  });

  it('preserves unsaved edits when creating the first page', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_first_page',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    store.addBlock('hero');

    expect(
      await store.createRepositoryPage(repository, { slug: 'landing', title: 'Landing' }),
    ).toBe(true);
    const id = store.currentPageId!;
    const document = await repository.loadPage(id);
    expect(document?.page.blocks).toHaveLength(1);
    expect(store.pages[0]?.blockCount).toBe(1);
  });

  it('saves drafts, switches pages preserving dirty edits, and publishes versions', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_switch_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const homeId = store.currentPageId!;
    const homeBlock = store.addBlock('hero');
    expect(await store.saveRepositoryPage(repository)).toBe(true);
    expect(store.isDirty).toBe(false);
    expect(store.lastAutosavedAt).not.toBeNull();
    expect(store.pages[0]?.blockCount).toBe(0);
    expect(store.pageSettings?.title).toBe('Home');
    const homeDraft = await repository.loadDraft(homeId);
    expect(homeDraft?.blocks).toHaveLength(1);
    expect(homeDraft?.blocks[0]?.id).toBe(homeBlock.id);
    expect((await repository.loadPage(homeId))?.page.blocks).toHaveLength(0);

    expect(await store.createRepositoryPage(repository, { slug: 'about', title: 'About' })).toBe(
      true,
    );
    const aboutId = store.currentPageId!;
    expect(aboutId).not.toBe(homeId);
    expect(store.pages).toHaveLength(2);

    const aboutBlock = store.addBlock('hero');
    expect(store.isDirty).toBe(true);
    const opened = await store.openRepositoryPage(repository, homeId);
    expect(opened, store.lastError ?? '').toBe(true);
    expect(store.currentPageId).toBe(homeId);
    expect(store.currentPage.blocks).toHaveLength(1);
    expect(store.currentPage.blocks[0]?.id).toBe(homeBlock.id);

    const aboutDraft = await repository.loadDraft(aboutId);
    expect(aboutDraft?.blocks).toHaveLength(1);
    expect(aboutDraft?.blocks[0]?.id).toBe(aboutBlock.id);
    expect((await repository.loadPage(aboutId))?.page.blocks).toHaveLength(0);

    expect(await store.publishRepositoryPage(repository)).toBe(true);
    expect(store.pageSettings?.status).toBe('published');
    expect(store.pageSettings?.publishedAt).toBeTypeOf('string');
    expect(store.pages.find((page) => page.id === homeId)?.status).toBe('published');
    expect(await repository.loadDraft(homeId)).toBeNull();
    const versions = await repository.listVersions(homeId);
    expect(versions).toHaveLength(1);
    expect(await repository.loadVersion(homeId, versions[0]!.id)).toEqual(store.currentPage);
  });

  it('keeps page drafts separate from published content and resumes them on load', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_draft_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const pageId = store.currentPageId!;
    const hero = store.addBlock('hero');
    expect(await store.publishRepositoryPage(repository)).toBe(true);
    expect((await repository.loadPage(pageId))?.page.blocks).toHaveLength(1);

    store.updateBlockContent(hero.id, { title: 'Draft title' });
    expect(await store.saveRepositoryPage(repository)).toBe(true);
    expect(store.isDirty).toBe(false);

    const publishedDocument = await repository.loadPage(pageId);
    const draftDocument = await repository.loadDraft(pageId);
    expect(publishedDocument?.page.blocks[0]?.content['title']).toBe(
      'Build Beautiful High-Performance Pages',
    );
    expect(draftDocument?.blocks[0]?.content['title']).toBe('Draft title');
    expect((await repository.listPages())[0]?.blockCount).toBe(1);

    const reloaded = new EditorStore();
    expect(await reloaded.initializeRepository(repository, pageId)).toBe(true);
    expect(reloaded.currentPage.blocks[0]?.content['title']).toBe('Draft title');

    expect(await reloaded.loadRepositoryDraft(repository, pageId)).toBe(true);
    expect(reloaded.currentPage.blocks[0]?.content['title']).toBe('Draft title');
    expect(await reloaded.publishRepositoryPage(repository)).toBe(true);
    expect(await repository.loadDraft(pageId)).toBeNull();
    expect((await repository.loadPage(pageId))?.page.blocks[0]?.content['title']).toBe(
      'Draft title',
    );
    expect(await repository.listVersions(pageId)).toHaveLength(2);
  });

  it('updates repository page metadata with slug validation and keeps seo in sync', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_metadata_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const homeId = store.currentPageId!;
    await store.createRepositoryPage(repository, { slug: 'about', title: 'About' });
    const aboutId = store.currentPageId!;

    expect(
      await store.updateRepositoryPageMetadata(repository, homeId, {
        slug: '  Inicio  ',
        title: 'Inicio',
        description: 'Portada principal',
      }),
    ).toBe(true);
    expect(store.currentPageId).toBe(aboutId);
    expect(store.pages.find((page) => page.id === homeId)).toMatchObject({
      slug: 'inicio',
      title: 'Inicio',
      description: 'Portada principal',
    });
    const homeDocument = await repository.loadPage(homeId);
    expect(homeDocument?.page.seo.title).toBe('Inicio');
    expect(homeDocument?.page.seo.description).toBe('Portada principal');

    expect(
      await store.updateRepositoryPageMetadata(repository, homeId, {
        slug: 'Bad Slug',
        title: 'Bad',
        description: '',
      }),
    ).toBe(false);
    expect(store.lastError).not.toBeNull();
    expect(
      await store.updateRepositoryPageMetadata(repository, homeId, {
        slug: 'about',
        title: 'Conflict',
        description: '',
      }),
    ).toBe(false);

    expect(
      await store.updateRepositoryPageMetadata(repository, aboutId, {
        slug: 'nosotros',
        title: 'Nosotros',
        description: 'Equipo',
      }),
    ).toBe(true);
    expect(store.pageSettings).toMatchObject({
      slug: 'nosotros',
      title: 'Nosotros',
      description: 'Equipo',
    });
    expect(store.currentPage.seo.title).toBe('Nosotros');
    expect(store.isDirty).toBe(false);

    store.addBlock('hero');
    expect(await store.saveRepositoryPage(repository)).toBe(true);
    expect(store.pageSettings?.title).toBe('Nosotros');
    expect(store.pages.find((page) => page.id === aboutId)?.blockCount).toBe(0);
    expect((await repository.loadDraft(aboutId))?.blocks).toHaveLength(1);
  });

  it('duplicates a repository page with a unique slug and opens the copy', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_duplicate_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, {
      slug: 'home',
      title: 'Home',
      description: 'Original',
    });
    const homeId = store.currentPageId!;
    const hero = store.addBlock('hero');
    store.updateBlockContent(hero.id, { title: 'Source hero' });
    expect(await store.publishRepositoryPage(repository)).toBe(true);

    expect(
      await store.duplicateRepositoryPage(repository, homeId, {
        slug: '  Home-Copy ',
        title: 'Home copy',
        description: 'Copied page',
      }),
    ).toBe(true);
    const copyId = store.currentPageId!;
    expect(copyId).not.toBe(homeId);
    expect(store.pageSettings).toMatchObject({
      id: copyId,
      slug: 'home-copy',
      title: 'Home copy',
      description: 'Copied page',
      status: 'draft',
    });
    expect(store.pages).toHaveLength(2);
    expect(store.currentPage.blocks[0]?.content['title']).toBe('Source hero');
    expect(store.currentPage.seo.title).toBe('Home copy');
    const copyDocument = await repository.loadPage(copyId);
    expect(copyDocument?.page.blocks[0]?.content['title']).toBe('Source hero');
    expect(await repository.listVersions(copyId)).toEqual([]);
    expect(await repository.listVersions(homeId)).toHaveLength(1);

    expect(
      await store.duplicateRepositoryPage(repository, homeId, {
        slug: 'home-copy',
        title: 'Conflict',
        description: '',
      }),
    ).toBe(false);
    expect(store.currentPageId).toBe(copyId);
    expect(
      await store.duplicateRepositoryPage(repository, homeId, {
        slug: 'Bad Slug',
        title: 'Bad',
        description: '',
      }),
    ).toBe(false);
  });

  it('discards a repository page draft and restores the published content', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_discard_draft_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const pageId = store.currentPageId!;
    const hero = store.addBlock('hero');
    expect(await store.publishRepositoryPage(repository)).toBe(true);

    store.updateBlockContent(hero.id, { title: 'Draft only' });
    expect(await store.saveRepositoryPage(repository)).toBe(true);
    expect((await repository.loadDraft(pageId))?.blocks[0]?.content['title']).toBe('Draft only');

    expect(await store.discardRepositoryDraft(repository, pageId)).toBe(true);
    expect(await repository.loadDraft(pageId)).toBeNull();
    expect(store.currentPage.blocks[0]?.content['title']).toBe(
      'Build Beautiful High-Performance Pages',
    );
    expect(store.isDirty).toBe(false);
    expect(store.pages[0]?.blockCount).toBe(1);
  });

  it('lists, compares, restores, renames and deletes per-page repository versions', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_versions_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const pageId = store.currentPageId!;
    const hero = store.addBlock('hero');
    expect(await store.publishRepositoryPage(repository)).toBe(true);

    store.updateBlockContent(hero.id, { title: 'Second version' });
    expect(await store.publishRepositoryPage(repository)).toBe(true);
    const published = await repository.listVersions(pageId);
    expect(published).toHaveLength(2);
    const firstId = published[1]!.id;
    const latestId = published[0]!.id;

    await store.loadRepositoryVersions(repository, pageId);
    expect(store.versions.map((version) => version.id)).toEqual([latestId, firstId]);

    const diff = await store.compareRepositoryVersion(repository, pageId, firstId);
    expect(diff?.hasChanges).toBe(true);
    expect(diff?.modified).toBe(1);
    expect(await store.compareRepositoryVersion(repository, pageId, 'missing')).toBeNull();

    expect(
      await store.renameRepositoryVersion(repository, pageId, firstId, '  Initial launch  '),
    ).toBe(true);
    expect(store.versions.find((version) => version.id === firstId)?.label).toBe('Initial launch');

    expect(await store.restoreRepositoryVersion(repository, pageId, firstId)).toBe(true);
    expect(store.isDirty).toBe(true);
    expect(store.currentPage.blocks[0]?.content['title']).toBe(
      'Build Beautiful High-Performance Pages',
    );
    expect(await store.restoreRepositoryVersion(repository, pageId, 'missing')).toBe(false);

    expect(await store.deleteRepositoryVersion(repository, pageId, latestId)).toBe(true);
    expect(store.versions.map((version) => version.id)).toEqual([firstId]);
    expect(await repository.loadVersion(pageId, latestId)).toBeNull();
  });

  it('deletes repository pages and falls back to another page or a blank default', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_delete_pages',
    });
    const store = new EditorStore();
    await store.initializeRepository(repository);
    await store.createRepositoryPage(repository, { slug: 'home', title: 'Home' });
    const homeId = store.currentPageId!;
    await store.createRepositoryPage(repository, { slug: 'about', title: 'About' });
    const aboutId = store.currentPageId!;

    expect(await store.deleteRepositoryPage(repository, homeId)).toBe(true);
    expect(store.pages.map((page) => page.id)).toEqual([aboutId]);
    expect(store.currentPageId).toBe(aboutId);

    expect(await store.deleteRepositoryPage(repository, aboutId)).toBe(true);
    expect(store.pages).toEqual([]);
    expect(store.currentPageId).toBeNull();
    expect(store.pageSettings).toBeNull();
    expect(store.currentPage.blocks).toEqual([]);
  });

  it('loads the requested page on initialize and reports repository errors', async () => {
    const repository = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_load_pages',
    });
    await repository.savePage('home', {
      slug: 'home',
      title: 'Home',
      page: validatePage(createDefaultPage(createDefaultSettings())),
    });
    await repository.savePage('about', {
      slug: 'about',
      title: 'About',
      page: validatePage(createDefaultPage(createDefaultSettings())),
    });
    const store = new EditorStore();

    expect(await store.initializeRepository(repository, 'about')).toBe(true);
    expect(store.currentPageId).toBe('about');
    expect(store.pageSettings?.title).toBe('About');
    expect(store.pages).toHaveLength(2);

    const invalid = new EditorStore();
    await invalid.initializeRepository(repository);
    expect(await invalid.saveRepositoryPage(repository)).toBe(true);
    expect(await invalid.createRepositoryPage(repository, { slug: 'Bad Slug' })).toBe(false);
    expect(invalid.lastError).not.toBeNull();
    expect(await invalid.openRepositoryPage(repository, 'missing')).toBe(false);
    expect(invalid.lastError).toBe('Page not found');
    invalid.clearError();
    expect(invalid.lastError).toBeNull();
  });

  it('exports pages as a backup and restores them into another repository', async () => {
    const source = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_source',
    });
    const sourceStore = new EditorStore();
    await sourceStore.initializeRepository(source);
    await sourceStore.createRepositoryPage(source, {
      slug: 'home',
      title: 'Home',
      description: 'Main page',
    });
    const homeHero = sourceStore.addBlock('hero');
    sourceStore.updateBlockContent(homeHero.id, { title: 'Published hero' });
    expect(await sourceStore.publishRepositoryPage(source)).toBe(true);
    const sourceHomeId = sourceStore.currentPageId ?? '';
    const [sourceVersion] = await source.listVersions(sourceHomeId);
    expect(sourceVersion).toBeDefined();
    await source.renameVersion(sourceHomeId, sourceVersion?.id ?? '', 'Launch');
    const labeledVersion = (await source.listVersions(sourceHomeId))[0];

    await sourceStore.createRepositoryPage(source, { slug: 'about', title: 'About' });
    const aboutHero = sourceStore.addBlock('hero');
    sourceStore.updateBlockContent(aboutHero.id, { title: 'Saved draft hero' });
    expect(await sourceStore.saveRepositoryPage(source)).toBe(true);
    sourceStore.updateBlockContent(aboutHero.id, { title: 'Unsaved draft hero' });

    const backup = await sourceStore.exportRepositoryBackup(source);
    expect(backup).not.toBeNull();
    const parsed = JSON.parse(backup ?? '') as {
      version: number;
      pages: Array<{
        slug: string;
        status: string;
        draft?: unknown;
        versions?: Array<{
          info: { id: string; createdAt: string; label?: string; status: string };
          page: unknown;
        }>;
      }>;
    };
    expect(parsed.version).toBe(2);
    expect(parsed.pages.map((page) => [page.slug, page.status])).toEqual([
      ['home', 'published'],
      ['about', 'draft'],
    ]);
    expect(parsed.pages[1]?.draft).toBeDefined();
    expect(parsed.pages[0]?.versions).toHaveLength(1);
    expect(parsed.pages[0]?.versions?.[0]?.info).toMatchObject({
      id: sourceVersion?.id,
      createdAt: sourceVersion?.createdAt,
      status: 'published',
      label: 'Launch',
      blockCount: 1,
    });

    const target = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_target',
    });
    const targetStore = new EditorStore();
    await targetStore.initializeRepository(target);
    expect(await targetStore.importRepositoryBackup(target, backup ?? '')).toBe(true);
    expect(targetStore.pages.map((page) => [page.slug, page.status, page.title])).toEqual([
      ['home', 'published', 'Home'],
      ['about', 'draft', 'About'],
    ]);
    expect(targetStore.currentPageId).toBe(targetStore.pages[0]?.id);
    expect(targetStore.currentPage.blocks[0]?.content['title']).toBe('Published hero');
    const restoredHomeId = targetStore.pages[0]?.id ?? '';
    const restoredAboutId = targetStore.pages[1]?.id ?? '';
    expect(labeledVersion).toBeDefined();
    const restoredVersions = await target.listVersions(restoredHomeId);
    expect(restoredVersions).toHaveLength(1);
    expect(restoredVersions[0]).toEqual(labeledVersion);
    expect(
      (await target.loadVersion(restoredHomeId, restoredVersions[0]?.id ?? ''))?.blocks[0]?.content[
        'title'
      ],
    ).toBe('Published hero');
    expect((await target.loadPage(restoredAboutId))?.page.blocks).toHaveLength(0);
    expect((await target.loadDraft(restoredAboutId))?.blocks[0]?.content['title']).toBe(
      'Unsaved draft hero',
    );
    expect(await targetStore.openRepositoryPage(target, restoredAboutId)).toBe(true);
    expect(targetStore.currentPage.blocks[0]?.content['title']).toBe('Unsaved draft hero');

    expect(await targetStore.importRepositoryBackup(target, backup ?? '')).toBe(false);
    expect(targetStore.pages).toHaveLength(2);
    expect(targetStore.lastError).toContain('in use');
    expect(await targetStore.importRepositoryBackup(target, '{"format":"other"}')).toBe(false);
    expect(targetStore.pages).toHaveLength(2);
  });

  it('rolls back pages created during a failed backup import', async () => {
    const source = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_rollback_source',
    });
    const sourceStore = new EditorStore();
    await sourceStore.initializeRepository(source);
    await sourceStore.createRepositoryPage(source, { slug: 'home', title: 'Home' });
    await sourceStore.publishRepositoryPage(source);
    await sourceStore.createRepositoryPage(source, { slug: 'about', title: 'About' });
    const backup = await sourceStore.exportRepositoryBackup(source);
    expect(backup).not.toBeNull();

    const failing = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_rollback_target',
    });
    failing.savePage = async () => {
      throw new Error('Write failed');
    };
    const failingStore = new EditorStore();
    await failingStore.initializeRepository(failing);
    expect(await failingStore.importRepositoryBackup(failing, backup ?? '')).toBe(false);
    expect(failingStore.lastError).toContain('Write failed');
    expect(await failing.listPages()).toEqual([]);
    expect(failingStore.pages).toEqual([]);
  });

  it('fails closed when a backup with versions targets a repository without importVersion', async () => {
    const source = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_no_import_source',
    });
    const sourceStore = new EditorStore();
    await sourceStore.initializeRepository(source);
    await sourceStore.createRepositoryPage(source, { slug: 'home', title: 'Home' });
    await sourceStore.publishRepositoryPage(source);
    const backup = await sourceStore.exportRepositoryBackup(source);
    expect(backup).not.toBeNull();

    const target = new LocalPageRepository({
      storage: new MockPageStorage(),
      prefix: 'store_backup_no_import_target',
    });
    (target as unknown as { importVersion?: unknown }).importVersion = undefined;
    const targetStore = new EditorStore();
    await targetStore.initializeRepository(target);
    expect(await targetStore.importRepositoryBackup(target, backup ?? '')).toBe(false);
    expect(targetStore.lastError).toContain('version history');
    expect(await target.listPages()).toEqual([]);
    expect(targetStore.pages).toEqual([]);
  });
});

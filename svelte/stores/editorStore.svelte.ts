// svelte/stores/editorStore.svelte.ts
import type { SavedPage, ValidatedPage } from '../../core/types/page';
import type { GlobalSettings } from '../../core/types/global';
import type { Block } from '../../core/types/block';
import type { HoverStyleProps, StyleProps } from '../../core/types/styles';
import type { StorageAdapter } from '../../core/storage/adapter';
import {
  validatePage,
  PageValidationError,
  type ValidationIssue,
} from '../../core/validators/validatePage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { createDefaultPage } from '../../core/page/defaultPage';
import { compileBlockCss, compileGlobalCss, compileVisibilityCss } from '../../core/compiler/css';
import { compileContainerLayoutCss } from '../../core/compiler/containerLayout';
import { extractSeo } from '../../core/seo/extractSeo';
import { flattenBlocks } from '../../core/page/flattenBlocks.js';
import { diffPageVersions, type PageDiff } from '../../core/history/pageDiff';
import { SvelteDate } from 'svelte/reactivity';
import type { SeoResult } from '../../core/types/seo';
import type { PageVersionInfo, VersionedStorageAdapter } from '../../core/storage/versionedAdapter';
import type {
  PageDocument,
  PageSettings,
  PageSummary,
  PageWriteInput,
} from '../../core/types/pageRepository';
import {
  MAX_PAGE_DESCRIPTION_LENGTH,
  MAX_PAGE_TITLE_LENGTH,
  isVersionedPageRepository,
  type PageRepository,
  type VersionedPageRepository,
} from '../../core/storage/pageRepository';
import {
  exportPagesBackupJson,
  importPagesBackupJson,
  PagesBackupInvalidError,
  type PagesBackupInputEntry,
} from '../pages/pageBackup';

import { getBlockSchema } from '../../core/blocks/registry';
import { applySiteTheme, compileSiteThemeCss, type SiteTheme } from '../../core/theme/siteTheme';
import { getExtensionBlockCss } from '../blocks/cssRegistry';
import { normalizeContainerWidths } from '../../core/blocks/container/presets';
import { MAX_BLOCK_DEPTH, MAX_CHILDREN_PER_CONTAINER, MAX_TOTAL_BLOCKS } from '../../core/limits';

export class EditorStore {
  currentPage = $state<SavedPage>(createDefaultPage(createDefaultSettings()));
  selectedBlockId = $state<string | null>(null);
  isDirty = $state<boolean>(false);
  isLoading = $state<boolean>(false);
  isSaving = $state<boolean>(false);
  isAutosaving = $state<boolean>(false);
  lastError = $state<string | null>(null);
  validationIssues = $state<ValidationIssue[]>([]);
  device = $state<'desktop' | 'tablet' | 'mobile'>('desktop');
  revision = $state<number>(0);
  lastAutosavedAt = $state<string | null>(null);
  versions = $state<PageVersionInfo[]>([]);
  isLoadingVersions = $state<boolean>(false);
  pages = $state<PageSummary[]>([]);
  currentPageId = $state<string | null>(null);
  pageSettings = $state<PageSettings | null>(null);
  isLoadingPages = $state<boolean>(false);
  siteTheme = $state<SiteTheme | null>(null);

  private history = $state.raw<string[]>([]);
  private historyIndex = $state(-1);
  private maxHistory = 50;
  private coalesceKey: string | null = null;
  private coalesceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSnapshotAt = 0;
  private readonly coalesceWindowMs = 750;

  constructor(initialPage?: SavedPage) {
    if (initialPage) {
      this.currentPage = initialPage;
    }
    this.recordSnapshot();
  }

  private clearCoalesceTimer(): void {
    if (this.coalesceTimer !== null) {
      clearTimeout(this.coalesceTimer);
      this.coalesceTimer = null;
    }
  }

  private scheduleCoalesceReset(): void {
    this.clearCoalesceTimer();
    this.coalesceTimer = setTimeout(() => {
      this.coalesceKey = null;
      this.coalesceTimer = null;
    }, this.coalesceWindowMs);
  }

  /** Ends the current typing group so the next edit starts a new history step. */
  flushHistory(): void {
    this.clearCoalesceTimer();
    this.coalesceKey = null;
  }

  private recordSnapshot(coalesceKey: string | null = null): void {
    const serialized = JSON.stringify(this.currentPage);
    if (this.historyIndex >= 0 && this.history[this.historyIndex] === serialized) {
      return;
    }
    this.validationIssues = [];
    this.lastError = null;
    this.revision += 1;

    const now = Date.now();
    const canCoalesce =
      coalesceKey !== null &&
      this.coalesceKey === coalesceKey &&
      now - this.lastSnapshotAt <= this.coalesceWindowMs &&
      this.historyIndex >= 0;

    if (canCoalesce) {
      const next = [...this.history];
      next[this.historyIndex] = serialized;
      this.history = next;
      this.lastSnapshotAt = now;
      this.scheduleCoalesceReset();
      return;
    }

    this.clearCoalesceTimer();
    // Truncar historia futura si estamos en medio de un undo
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    this.history.push(serialized);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }
    this.coalesceKey = coalesceKey;
    this.lastSnapshotAt = now;
    if (coalesceKey !== null) this.scheduleCoalesceReset();
  }

  get canUndo(): boolean {
    return this.historyIndex > 0;
  }

  get canRedo(): boolean {
    return this.historyIndex < this.history.length - 1;
  }

  undo(): boolean {
    if (!this.canUndo) return false;
    this.flushHistory();
    this.historyIndex--;
    const snapshot = this.history[this.historyIndex];
    if (snapshot) {
      this.currentPage = JSON.parse(snapshot) as SavedPage;
      this.isDirty = true;
      return true;
    }
    return false;
  }

  redo(): boolean {
    if (!this.canRedo) return false;
    this.flushHistory();
    this.historyIndex++;
    const snapshot = this.history[this.historyIndex];
    if (snapshot) {
      this.currentPage = JSON.parse(snapshot) as SavedPage;
      this.isDirty = true;
      return true;
    }
    return false;
  }

  get settings(): GlobalSettings {
    return this.currentPage.globalSettings;
  }

  get blocks(): Block[] {
    return this.currentPage.blocks;
  }

  get selectedBlock(): Block | null {
    if (!this.selectedBlockId) return null;
    return this.findBlock(this.selectedBlockId);
  }

  private findBlock(id: string, blocks: Block[] = this.currentPage.blocks): Block | null {
    for (const block of blocks) {
      if (block.id === id) return block;
      if (block.children) {
        const found = this.findBlock(id, block.children);
        if (found) return found;
      }
    }
    return null;
  }

  private updateBlockTree(blocks: Block[], id: string, updater: (block: Block) => Block): Block[] {
    return blocks.map((block) => {
      if (block.id === id) return updater(block);
      if (block.children) {
        return { ...block, children: this.updateBlockTree(block.children, id, updater) };
      }
      return block;
    });
  }

  private removeBlockTree(blocks: Block[], id: string): Block[] {
    return blocks
      .filter((block) => block.id !== id)
      .map((block) =>
        block.children ? { ...block, children: this.removeBlockTree(block.children, id) } : block,
      );
  }

  private containsBlock(block: Block, id: string): boolean {
    if (block.id === id) return true;
    return block.children?.some((child) => this.containsBlock(child, id)) ?? false;
  }

  private depthOf(id: string, blocks: Block[] = this.currentPage.blocks, depth = 0): number {
    for (const block of blocks) {
      if (block.id === id) return depth;
      if (block.children) {
        const found = this.depthOf(id, block.children, depth + 1);
        if (found >= 0) return found;
      }
    }
    return -1;
  }

  private subtreeHeight(block: Block): number {
    if (!block.children || block.children.length === 0) return 1;
    return 1 + Math.max(...block.children.map((child) => this.subtreeHeight(child)));
  }

  private insertAt(blocks: Block[], block: Block, index: number): Block[] {
    const next = [...blocks];
    const target = Math.max(0, Math.min(index, next.length));
    next.splice(target, 0, block);
    return next;
  }

  moveBlock(id: string, targetParentId: string | null, targetIndex: number): boolean {
    const block = this.findBlock(id);
    if (!block) return false;

    if (targetParentId === id || this.containsBlock(block, targetParentId ?? '')) {
      return false;
    }

    const parent = targetParentId ? this.findBlock(targetParentId) : null;
    if (targetParentId && (!parent || !getBlockSchema(parent.type)?.allowsChildren)) {
      return false;
    }

    const targetDepth = targetParentId ? this.depthOf(targetParentId) + 1 : 0;
    if (targetDepth < 0 || targetDepth + this.subtreeHeight(block) - 1 > MAX_BLOCK_DEPTH) {
      return false;
    }

    let next = this.removeBlockTree(this.currentPage.blocks, id);
    if (targetParentId && parent) {
      next = this.updateBlockTree(next, targetParentId, (target) => ({
        ...target,
        children: this.insertAt(target.children ?? [], block, targetIndex),
      }));
    } else {
      next = this.insertAt(next, block, targetIndex);
    }

    this.currentPage.blocks = next;
    this.selectedBlockId = id;
    this.isDirty = true;
    this.recordSnapshot();
    return true;
  }

  duplicateBlock(id: string): Block | null {
    const original = this.findBlock(id);
    if (!original) return null;
    const location = this.findBlockLocation(id);
    if (!location) return null;

    const addedBlocks = flattenBlocks([original]).length;
    if (flattenBlocks(this.currentPage.blocks).length + addedBlocks > 200) return null;

    let copy: Block;
    if (location.parentId) {
      const parent = this.findBlock(location.parentId);
      if (!parent) return null;
      if ((parent.children?.length ?? 0) >= 50) return null;
      copy = this.cloneBlockWithNewIds(original);
      this.currentPage.blocks = this.updateBlockTree(
        this.currentPage.blocks,
        location.parentId,
        (parentBlock) => {
          const nextChildren = [...(parentBlock.children ?? [])];
          nextChildren.splice(location.index + 1, 0, copy);
          return { ...parentBlock, children: nextChildren };
        },
      );
    } else {
      if (this.currentPage.blocks.length >= 100) return null;
      copy = this.cloneBlockWithNewIds(original);
      const nextBlocks = [...this.currentPage.blocks];
      nextBlocks.splice(location.index + 1, 0, copy);
      this.currentPage.blocks = nextBlocks;
    }

    this.selectedBlockId = copy.id;
    this.isDirty = true;
    this.recordSnapshot();
    return copy;
  }

  moveBlockUp(id: string): boolean {
    return this.moveBlockByOffset(id, -1);
  }

  moveBlockDown(id: string): boolean {
    return this.moveBlockByOffset(id, 1);
  }

  private findBlockLocation(
    id: string,
    blocks: Block[] = this.currentPage.blocks,
    parentId: string | null = null,
  ): { parentId: string | null; index: number } | null {
    const index = blocks.findIndex((block) => block.id === id);
    if (index >= 0) return { parentId, index };
    for (const block of blocks) {
      if (!block.children) continue;
      const found = this.findBlockLocation(id, block.children, block.id);
      if (found) return found;
    }
    return null;
  }

  private cloneBlockWithNewIds(block: Block): Block {
    const copy = JSON.parse(JSON.stringify(block)) as Block;
    copy.id = `b_${block.type}_${crypto.randomUUID()}`;
    if (copy.children) {
      copy.children = copy.children.map((child) => this.cloneBlockWithNewIds(child));
    }
    return copy;
  }

  private moveBlockByOffset(id: string, offset: -1 | 1): boolean {
    const moveInList = (blocks: Block[]): { blocks: Block[]; moved: boolean } => {
      const index = blocks.findIndex((block) => block.id === id);
      if (index >= 0) {
        const target = index + offset;
        if (target < 0 || target >= blocks.length) return { blocks, moved: false };
        const next = [...blocks];
        const [item] = next.splice(index, 1);
        if (!item) return { blocks, moved: false };
        next.splice(target, 0, item);
        return { blocks: next, moved: true };
      }

      for (let indexChild = 0; indexChild < blocks.length; indexChild += 1) {
        const block = blocks[indexChild];
        if (!block?.children?.length) continue;
        const result = moveInList(block.children);
        if (result.moved) {
          const next = [...blocks];
          next[indexChild] = { ...block, children: result.blocks };
          return { blocks: next, moved: true };
        }
      }
      return { blocks, moved: false };
    };

    const result = moveInList(this.currentPage.blocks);
    if (!result.moved) return false;
    this.currentPage.blocks = result.blocks;
    this.selectedBlockId = id;
    this.isDirty = true;
    this.recordSnapshot();
    return true;
  }

  get effectiveSettings(): GlobalSettings {
    return this.siteTheme
      ? applySiteTheme(this.currentPage.globalSettings, this.siteTheme)
      : this.currentPage.globalSettings;
  }

  setSiteTheme(theme: SiteTheme | null): void {
    this.siteTheme = theme;
  }

  get globalCss(): string {
    return compileGlobalCss(this.effectiveSettings);
  }

  get previewCss(): string {
    const settings = this.effectiveSettings;
    // Keep the live editor CSS scoped to the page canvas so global rules
    // (`:root`, `body`, headings, theme/pack CSS) never style editor chrome.
    const canvasScope = '.canvas-container';
    const globalCss = compileGlobalCss(settings, { scopeSelector: canvasScope });
    const themeCss = this.siteTheme
      ? compileSiteThemeCss(settings, this.siteTheme, { scopeSelector: canvasScope })
      : '';
    const visibilityCss = compileVisibilityCss(settings);
    const allBlocks = flattenBlocks(this.currentPage.blocks);
    const containers = allBlocks.filter((block) => block.type === 'container');
    const containerLayoutCss = containers.map((block) =>
      compileContainerLayoutCss(block.id, block.content, settings, {
        root: `.builder-block[data-block-id="${block.id}"]`,
        inner: `.sb-${block.id} > .sb-container-inner`,
      }),
    );
    const containerSupportCss =
      containers.length > 0
        ? [
            `.sb-container--row > .sb-container-inner > .builder-block,
.sb-container--row-reverse > .sb-container-inner > .builder-block {
  min-width: 0;
  box-sizing: border-box;
}
.sb-container--row > .sb-container-inner > .builder-block:not(.builder-block-container),
.sb-container--row-reverse > .sb-container-inner > .builder-block:not(.builder-block-container) {
  flex: 1 1 0;
}
.sb-container--row > .sb-container-inner > .builder-block-container,
.sb-container--row-reverse > .sb-container-inner > .builder-block-container {
  flex: 0 1 auto;
}`,
          ]
        : [];
    const blockCss = allBlocks
      .map((block) =>
        compileBlockCss(
          block.id,
          block.styles ?? {},
          settings.layout.breakpoints,
          settings,
          block.responsive,
          block.customCss,
        ),
      )
      .filter((css) => css.trim().length > 0);

    const hoverPreviewCss = allBlocks
      .map((block) => {
        const tabletHover = block.responsive?.tablet?.hover;
        const mobileHover = block.responsive?.mobile?.hover;
        if (!block.styles?.hover && !tabletHover && !mobileHover) return '';
        const responsiveHover: { tablet?: StyleProps; mobile?: StyleProps } = {};
        if (tabletHover) responsiveHover.tablet = { hover: tabletHover };
        if (mobileHover) responsiveHover.mobile = { hover: mobileHover };
        return compileBlockCss(
          block.id,
          block.styles?.hover ? { hover: block.styles.hover } : {},
          settings.layout.breakpoints,
          settings,
          responsiveHover,
        ).replaceAll(
          `.sb-${block.id}:hover`,
          `.builder-block[data-block-id="${block.id}"]:hover .sb-${block.id}`,
        );
      })
      .filter((css) => css.trim().length > 0);

    const extensionBlockCss = getExtensionBlockCss(allBlocks.map((block) => block.type));
    const scopedExtensionBlockCss =
      extensionBlockCss.trim().length > 0
        ? `@scope (${canvasScope}) {\n${extensionBlockCss}\n}`
        : '';

    return [
      globalCss,
      themeCss,
      visibilityCss,
      scopedExtensionBlockCss,
      ...containerLayoutCss,
      ...containerSupportCss,
      ...blockCss,
      ...hoverPreviewCss,
    ]
      .filter((css) => css.length > 0)
      .join('\n\n');
  }

  selectBlock(id: string | null): void {
    this.selectedBlockId = id;
  }

  setDevice(device: 'desktop' | 'tablet' | 'mobile'): void {
    this.device = device;
  }

  effectiveStyles(block: Block): StyleProps {
    if (this.device === 'desktop') return block.styles ?? {};
    return {
      ...block.styles,
      ...block.responsive?.[this.device],
    };
  }

  effectiveHoverStyles(block: Block): HoverStyleProps {
    const desktop = block.styles?.hover ?? {};
    if (this.device === 'desktop') return desktop;
    if (this.device === 'tablet') {
      return { ...desktop, ...block.responsive?.tablet?.hover };
    }
    return {
      ...desktop,
      ...block.responsive?.tablet?.hover,
      ...block.responsive?.mobile?.hover,
    };
  }

  addBlock(type: string, parentId: string | null = null, index?: number): Block {
    const schema = getBlockSchema(type);
    const defaults = schema ? structuredClone(schema.defaults) : {};
    const id = `b_${type}_${crypto.randomUUID()}`;
    const newBlock: Block = {
      id,
      type,
      content: defaults,
      styles: {},
      advanced: {},
    };

    const parent = parentId ? this.findBlock(parentId) : null;
    if (parent && getBlockSchema(parent.type)?.allowsChildren) {
      this.currentPage.blocks = this.updateBlockTree(
        this.currentPage.blocks,
        parent.id,
        (block) => {
          const children = [...(block.children ?? [])];
          const target = Math.max(0, Math.min(index ?? children.length, children.length));
          children.splice(target, 0, newBlock);
          return { ...block, children };
        },
      );
    } else {
      const next = [...this.currentPage.blocks];
      const target = Math.max(0, Math.min(index ?? next.length, next.length));
      next.splice(target, 0, newBlock);
      this.currentPage.blocks = next;
    }

    this.selectedBlockId = id;
    this.isDirty = true;
    this.recordSnapshot();
    return newBlock;
  }

  addChildContainer(parentId: string): Block | null {
    const parent = this.findBlock(parentId);
    if (!parent || parent.type !== 'container') return null;
    if ((parent.children?.length ?? 0) >= MAX_CHILDREN_PER_CONTAINER) return null;
    const depth = this.depthOf(parentId);
    if (depth < 0 || depth + 1 > MAX_BLOCK_DEPTH) return null;
    if (flattenBlocks(this.currentPage.blocks).length >= MAX_TOTAL_BLOCKS) return null;
    return this.addBlock('container', parentId);
  }

  applyContainerPreset(id: string, widths: readonly number[]): Block | null {
    const target = this.findBlock(id);
    if (!target || target.type !== 'container') return null;
    if ((target.children?.length ?? 0) > 0) return null;

    const widthValues = normalizeContainerWidths(widths);
    if (!widthValues || widthValues.length > MAX_CHILDREN_PER_CONTAINER) return null;

    const targetDepth = this.depthOf(id);
    if (targetDepth < 0 || targetDepth + 1 > MAX_BLOCK_DEPTH) return null;

    const currentCount = flattenBlocks(this.currentPage.blocks).length;
    if (currentCount + widthValues.length > MAX_TOTAL_BLOCKS) return null;

    const columns: Block[] = widthValues.map((width) => ({
      id: `b_container_${crypto.randomUUID()}`,
      type: 'container',
      content: { direction: 'column', contentWidth: 'full', width },
      styles: {},
      advanced: {},
    }));
    const firstColumn = columns[0];
    if (!firstColumn) return null;

    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (block) => ({
      ...block,
      content: {
        ...block.content,
        direction: 'row',
        width: typeof block.content['width'] === 'string' ? block.content['width'] : '100%',
        gapRow: '0px',
        gapColumn: '0px',
      },
      children: columns,
    }));

    this.selectedBlockId = firstColumn.id;
    this.isDirty = true;
    this.recordSnapshot();
    return firstColumn;
  }

  removeBlock(id: string): void {
    this.currentPage.blocks = this.removeBlockTree(this.currentPage.blocks, id);
    if (this.selectedBlockId === id || !this.findBlock(id)) {
      this.selectedBlockId = null;
    }
    this.isDirty = true;
    this.recordSnapshot();
  }

  updateBlockContent(id: string, patch: Record<string, unknown>): void {
    if (!this.findBlock(id)) return;
    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (current) => ({
      ...current,
      content: { ...current.content, ...patch },
    }));
    this.isDirty = true;
    this.recordSnapshot(`content:${id}`);
  }

  updateBlockStyles(id: string, patch: Record<string, unknown>): void {
    if (!this.findBlock(id)) return;
    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (current) =>
      this.device === 'desktop'
        ? {
            ...current,
            styles: { ...current.styles, ...patch },
          }
        : {
            ...current,
            responsive: {
              ...current.responsive,
              [this.device]: {
                ...current.responsive?.[this.device],
                ...patch,
              },
            },
          },
    );
    this.isDirty = true;
    this.recordSnapshot(`styles:${id}:${this.device}`);
  }

  updateBlockHoverStyles(id: string, patch: Record<string, unknown>): void {
    if (!this.findBlock(id)) return;
    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (current) => {
      const source =
        this.device === 'desktop'
          ? current.styles?.hover
          : current.responsive?.[this.device]?.hover;
      const hover: Record<string, unknown> = { ...(source ?? {}) };
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) {
          delete hover[key];
        } else {
          hover[key] = value;
        }
      }
      if (this.device === 'desktop') {
        return {
          ...current,
          styles: {
            ...(current.styles ?? {}),
            hover: hover as NonNullable<StyleProps['hover']>,
          },
        };
      }
      return {
        ...current,
        responsive: {
          ...(current.responsive ?? {}),
          [this.device]: {
            ...(current.responsive?.[this.device] ?? {}),
            hover: hover as NonNullable<StyleProps['hover']>,
          },
        },
      };
    });
    this.isDirty = true;
    this.recordSnapshot(`hover:${id}:${this.device}`);
  }

  updateBlockAdvanced(id: string, patch: Record<string, unknown>): void {
    if (!this.findBlock(id)) return;
    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (current) => ({
      ...current,
      advanced: { ...current.advanced, ...patch },
    }));
    this.isDirty = true;
    this.recordSnapshot(`advanced:${id}`);
  }

  updateBlockCustomCss(id: string, customCss: string): void {
    if (!this.findBlock(id)) return;
    this.currentPage.blocks = this.updateBlockTree(this.currentPage.blocks, id, (current) => {
      const next: Block = { ...current };
      if (customCss.trim().length === 0) {
        delete next.customCss;
      } else {
        next.customCss = customCss;
      }
      return next;
    });
    this.isDirty = true;
    this.recordSnapshot(`customCss:${id}`);
  }

  moveBlocks(from: number, to: number): void {
    if (
      from < 0 ||
      from >= this.currentPage.blocks.length ||
      to < 0 ||
      to >= this.currentPage.blocks.length
    )
      return;
    const nextBlocks = [...this.currentPage.blocks];
    const item = nextBlocks.splice(from, 1)[0];
    if (!item) return;
    nextBlocks.splice(to, 0, item);
    this.currentPage.blocks = nextBlocks;
    this.isDirty = true;
    this.recordSnapshot();
  }

  previewReorderBlocks(blocks: Block[]): void {
    this.currentPage.blocks = [...blocks];
    this.isDirty = true;
  }

  reorderBlocks(blocks: Block[]): void {
    this.currentPage.blocks = [...blocks];
    this.isDirty = true;
    this.recordSnapshot();
  }

  updateSettings(newSettings: GlobalSettings): void {
    this.currentPage.globalSettings = newSettings;
    this.isDirty = true;
    this.recordSnapshot('settings');
  }

  updateSeo(patch: Partial<SeoResult>): void {
    const current = this.currentPage.seo;
    const next: SeoResult = {
      title: patch.title ?? current.title,
      description: patch.description ?? current.description,
      og: {
        title: patch.og?.title ?? current.og.title,
        description: patch.og?.description ?? current.og.description,
        ...(patch.og?.image !== undefined
          ? patch.og.image
            ? { image: patch.og.image }
            : {}
          : current.og.image
            ? { image: current.og.image }
            : {}),
      },
      jsonLd: patch.jsonLd ?? current.jsonLd,
      ...(patch.canonical !== undefined
        ? patch.canonical
          ? { canonical: patch.canonical }
          : {}
        : current.canonical
          ? { canonical: current.canonical }
          : {}),
      ...(patch.language !== undefined
        ? patch.language
          ? { language: patch.language }
          : {}
        : current.language
          ? { language: current.language }
          : {}),
    };
    this.currentPage.seo = next;
    this.isDirty = true;
    this.recordSnapshot('seo');
  }

  applyTemplate(page: SavedPage): boolean {
    this.lastError = null;
    this.validationIssues = [];
    try {
      const validated = validatePage(page);
      this.currentPage = validated;
      this.selectedBlockId = null;
      this.isDirty = true;
      this.recordSnapshot();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Template error');
      return false;
    }
  }

  setBlocks(blocks: Block[]): void {
    this.currentPage.blocks = blocks;
    this.isDirty = true;
    this.recordSnapshot();
  }

  private recordError(err: unknown, fallback: string): void {
    this.lastError = err instanceof Error ? err.message : fallback;
    if (err instanceof PageValidationError) {
      this.validationIssues = err.issues;
    }
  }

  clearError(): void {
    this.lastError = null;
  }

  private generatePageId(): string {
    const suffix =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}`;
    return `page-${suffix}`;
  }

  private prepareValidatedPage(): ValidatedPage {
    const extracted = extractSeo(this.currentPage.blocks, this.currentPage.globalSettings);
    const currentSeo = this.currentPage.seo;
    const og = {
      title: currentSeo.og.title || extracted.og.title,
      description: currentSeo.og.description || extracted.og.description,
      ...(currentSeo.og.image
        ? { image: currentSeo.og.image }
        : extracted.og.image
          ? { image: extracted.og.image }
          : {}),
    };
    const nextSeo = {
      ...currentSeo,
      title: currentSeo.title || extracted.title,
      description: currentSeo.description || extracted.description,
      og,
      jsonLd: extracted.jsonLd.length > 0 ? extracted.jsonLd : currentSeo.jsonLd,
    };

    // Validation is the only path to a ValidatedPage (I3 / I4).
    return validatePage({ ...this.currentPage, seo: nextSeo });
  }

  private beginPersist(): void {
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
  }

  async load(adapter: StorageAdapter): Promise<boolean> {
    this.isLoading = true;
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
    try {
      const data = await adapter.load();
      if (data) {
        this.currentPage = validatePage(data);
        this.history = [];
        this.historyIndex = -1;
        this.recordSnapshot();
      }
      this.isDirty = false;
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown load error');
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  async save(adapter: StorageAdapter): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      const validated = this.prepareValidatedPage();
      this.currentPage = validated;
      await adapter.save(validated);
      this.isDirty = false;
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown save error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async saveDraft(adapter: VersionedStorageAdapter): Promise<boolean> {
    if (!adapter.saveDraft) return false;
    this.isAutosaving = true;
    this.beginPersist();
    try {
      const validated = this.prepareValidatedPage();
      this.currentPage = validated;
      await adapter.saveDraft(validated);
      this.isDirty = false;
      this.lastAutosavedAt = new SvelteDate().toISOString();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown draft save error');
      return false;
    } finally {
      this.isAutosaving = false;
    }
  }

  async publish(adapter: StorageAdapter): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      const validated = this.prepareValidatedPage();
      this.currentPage = validated;
      if (typeof (adapter as VersionedStorageAdapter).publish === 'function') {
        await (adapter as VersionedStorageAdapter).publish?.(validated);
      } else {
        await adapter.save(validated);
      }
      this.isDirty = false;
      this.lastAutosavedAt = null;
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown publish error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async loadDraft(adapter: VersionedStorageAdapter): Promise<boolean> {
    if (!adapter.loadDraft) return false;
    this.isLoading = true;
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
    try {
      const data = await adapter.loadDraft();
      if (!data) return false;
      this.currentPage = validatePage(data);
      this.selectedBlockId = null;
      this.isDirty = false;
      this.recordSnapshot();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown draft load error');
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  async loadVersions(adapter: VersionedStorageAdapter): Promise<void> {
    if (!adapter.listVersions) {
      this.versions = [];
      return;
    }
    this.isLoadingVersions = true;
    try {
      this.versions = await adapter.listVersions();
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version history error');
    } finally {
      this.isLoadingVersions = false;
    }
  }

  async restoreVersion(adapter: VersionedStorageAdapter, id: string): Promise<boolean> {
    if (!adapter.loadVersion) return false;
    try {
      const data = await adapter.loadVersion(id);
      if (!data) return false;
      this.currentPage = validatePage(data);
      this.selectedBlockId = null;
      this.isDirty = true;
      this.recordSnapshot();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown restore error');
      return false;
    }
  }

  async compareVersion(adapter: VersionedStorageAdapter, id: string): Promise<PageDiff | null> {
    if (!adapter.loadVersion) return null;
    try {
      const data = await adapter.loadVersion(id);
      if (!data) return null;
      return diffPageVersions(validatePage(data), this.currentPage);
    } catch (err: unknown) {
      this.recordError(err, 'Unknown compare error');
      return null;
    }
  }

  async deleteVersion(adapter: VersionedStorageAdapter, id: string): Promise<boolean> {
    if (!adapter.deleteVersion) return false;
    try {
      await adapter.deleteVersion(id);
      await this.loadVersions(adapter);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version delete error');
      return false;
    }
  }

  async renameVersion(
    adapter: VersionedStorageAdapter,
    id: string,
    label: string,
  ): Promise<boolean> {
    if (!adapter.renameVersion) return false;
    try {
      await adapter.renameVersion(id, label);
      await this.loadVersions(adapter);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version rename error');
      return false;
    }
  }

  private applyRepositoryDocument(document: PageDocument): void {
    const validated = validatePage(document.page);
    this.currentPage = validated;
    this.currentPageId = document.settings.id;
    this.pageSettings = document.settings;
    this.selectedBlockId = null;
    this.history = [];
    this.historyIndex = -1;
    this.isDirty = false;
    this.recordSnapshot();
  }

  private async resolveRepositoryDocument(
    repository: PageRepository,
    id: string,
  ): Promise<PageDocument | null> {
    const document = await repository.loadPage(id);
    if (!document) return null;
    const versioned = isVersionedPageRepository(repository) ? repository : null;
    if (versioned?.loadDraft) {
      const draft = await versioned.loadDraft(id);
      if (draft) {
        return { settings: document.settings, page: draft };
      }
    }
    return document;
  }

  private upsertPageSummary(settings: PageSettings, blockCount: number): void {
    const summary: PageSummary = { ...settings, blockCount };
    this.pages = this.pages.some((page) => page.id === settings.id)
      ? this.pages.map((page) => (page.id === settings.id ? summary : page))
      : [...this.pages, summary];
  }

  private buildPageWriteInput(id: string, validated: ValidatedPage): PageWriteInput {
    const settings = this.pageSettings;
    const slug = settings?.slug ?? id;
    const titleSource = validated.seo.title.trim();
    const descriptionSource = validated.seo.description.trim();
    const title = (titleSource || settings?.title || slug).slice(0, MAX_PAGE_TITLE_LENGTH);
    const description = (descriptionSource || settings?.description || '').slice(
      0,
      MAX_PAGE_DESCRIPTION_LENGTH,
    );
    return {
      slug,
      title,
      description,
      page: validated,
    };
  }

  async loadPages(repository: PageRepository): Promise<boolean> {
    this.isLoadingPages = true;
    try {
      this.pages = await repository.listPages();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page list error');
      return false;
    } finally {
      this.isLoadingPages = false;
    }
  }

  async initializeRepository(
    repository: PageRepository,
    preferredPageId?: string,
  ): Promise<boolean> {
    this.isLoading = true;
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
    try {
      const pages = await repository.listPages();
      this.pages = pages;
      if (pages.length === 0) {
        this.currentPage = createDefaultPage(createDefaultSettings());
        this.currentPageId = null;
        this.pageSettings = null;
        this.selectedBlockId = null;
        this.history = [];
        this.historyIndex = -1;
        this.isDirty = false;
        this.recordSnapshot();
        return true;
      }
      const target = pages.find((page) => page.id === preferredPageId) ?? pages[0];
      if (!target) return true;
      const document = await this.resolveRepositoryDocument(repository, target.id);
      if (!document) {
        this.lastError = 'Page not found';
        return false;
      }
      this.applyRepositoryDocument(document);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page load error');
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  async openRepositoryPage(repository: PageRepository, id: string): Promise<boolean> {
    if (this.currentPageId === id) return true;
    if (this.currentPageId && this.isDirty) {
      const saved = await this.saveRepositoryPage(repository);
      if (!saved) return false;
    }
    this.isLoading = true;
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
    try {
      const document = await this.resolveRepositoryDocument(repository, id);
      if (!document) {
        this.lastError = 'Page not found';
        return false;
      }
      this.applyRepositoryDocument(document);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page load error');
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  async createRepositoryPage(
    repository: PageRepository,
    input: { slug: string; title?: string; description?: string },
  ): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      const sourcePage =
        this.currentPageId === null && this.isDirty
          ? this.currentPage
          : createDefaultPage(createDefaultSettings());
      const title = input.title?.trim();
      const description = input.description?.trim();
      const page = validatePage({
        ...sourcePage,
        seo: {
          ...sourcePage.seo,
          ...(title ? { title } : {}),
          ...(description ? { description } : {}),
        },
      });
      const id = this.generatePageId();
      const settings = await repository.savePage(id, {
        slug: input.slug,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        page,
      });
      this.currentPage = page;
      this.currentPageId = settings.id;
      this.pageSettings = settings;
      this.selectedBlockId = null;
      this.history = [];
      this.historyIndex = -1;
      this.isDirty = false;
      this.recordSnapshot();
      this.upsertPageSummary(settings, flattenBlocks(page.blocks).length);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page create error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async saveRepositoryPage(repository: PageRepository): Promise<boolean> {
    const id = this.currentPageId;
    if (!id) {
      this.lastError = 'No active page selected';
      return false;
    }
    this.isSaving = true;
    this.beginPersist();
    try {
      const validated = this.prepareValidatedPage();
      this.currentPage = validated;
      const input = this.buildPageWriteInput(id, validated);
      const versioned = isVersionedPageRepository(repository) ? repository : null;
      if (versioned?.saveDraft) {
        await versioned.saveDraft(id, input);
        this.isDirty = false;
        this.lastAutosavedAt = new SvelteDate().toISOString();
        return true;
      }
      const settings = await repository.savePage(id, input);
      this.pageSettings = settings;
      this.isDirty = false;
      this.lastAutosavedAt = new SvelteDate().toISOString();
      this.upsertPageSummary(settings, flattenBlocks(validated.blocks).length);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page save error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async publishRepositoryPage(repository: PageRepository): Promise<boolean> {
    const id = this.currentPageId;
    if (!id) {
      this.lastError = 'No active page selected';
      return false;
    }
    this.isSaving = true;
    this.beginPersist();
    try {
      const validated = this.prepareValidatedPage();
      this.currentPage = validated;
      const input = this.buildPageWriteInput(id, validated);
      const versioned = isVersionedPageRepository(repository) ? repository : null;
      const settings =
        versioned?.publishPage && typeof versioned.publishPage === 'function'
          ? await versioned.publishPage(id, input)
          : await repository.savePage(id, input);
      this.pageSettings = settings;
      this.isDirty = false;
      this.lastAutosavedAt = null;
      this.upsertPageSummary(settings, flattenBlocks(validated.blocks).length);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page publish error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async duplicateRepositoryPage(
    repository: PageRepository,
    sourceId: string,
    input: { slug: string; title?: string; description?: string },
  ): Promise<boolean> {
    if (this.currentPageId === sourceId && this.isDirty) {
      const saved = await this.saveRepositoryPage(repository);
      if (!saved) return false;
    }
    this.isSaving = true;
    this.beginPersist();
    try {
      let base: ValidatedPage;
      if (this.currentPageId === sourceId) {
        base = this.prepareValidatedPage();
      } else {
        const document = await this.resolveRepositoryDocument(repository, sourceId);
        if (!document) {
          this.lastError = 'Page not found';
          return false;
        }
        base = validatePage(document.page);
      }
      const title = input.title?.trim();
      const description = input.description?.trim();
      const page = validatePage({
        ...base,
        seo: {
          ...base.seo,
          ...(title ? { title } : {}),
          ...(description ? { description } : {}),
        },
      });
      const id = this.generatePageId();
      const settings = await repository.savePage(id, {
        slug: input.slug,
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
        page,
      });
      this.currentPage = page;
      this.currentPageId = settings.id;
      this.pageSettings = settings;
      this.selectedBlockId = null;
      this.history = [];
      this.historyIndex = -1;
      this.isDirty = false;
      this.recordSnapshot();
      this.upsertPageSummary(settings, flattenBlocks(page.blocks).length);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page duplicate error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async updateRepositoryPageMetadata(
    repository: PageRepository,
    id: string,
    input: { slug: string; title: string; description: string },
  ): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      const document = await repository.loadPage(id);
      if (!document) {
        this.lastError = 'Page not found';
        return false;
      }
      const title = input.title.trim();
      const description = input.description.trim();
      const committedBase = validatePage(document.page);
      const updatedCommitted = validatePage({
        ...committedBase,
        seo: { ...committedBase.seo, title, description },
      });
      const settings = await repository.savePage(id, {
        slug: input.slug,
        title,
        description,
        page: updatedCommitted,
      });
      this.upsertPageSummary(settings, flattenBlocks(updatedCommitted.blocks).length);
      if (this.currentPageId === id) {
        const updatedCurrent = validatePage({
          ...this.currentPage,
          seo: { ...this.currentPage.seo, title, description },
        });
        this.currentPage = updatedCurrent;
        this.pageSettings = settings;
        const versioned = isVersionedPageRepository(repository) ? repository : null;
        if (versioned?.loadDraft && versioned.saveDraft) {
          const existingDraft = await versioned.loadDraft(id);
          if (existingDraft) {
            await versioned.saveDraft(id, {
              slug: input.slug,
              title,
              description,
              page: updatedCurrent,
            });
          }
        }
        this.lastAutosavedAt = new SvelteDate().toISOString();
        this.recordSnapshot();
      }
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page metadata error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async exportRepositoryBackup(repository: PageRepository): Promise<string | null> {
    this.isSaving = true;
    this.beginPersist();
    try {
      if (this.currentPageId && this.isDirty) {
        const saved = await this.saveRepositoryPage(repository);
        if (!saved) return null;
      }
      const summaries = await repository.listPages();
      const versioned = isVersionedPageRepository(repository) ? repository : null;
      const entries: PagesBackupInputEntry[] = [];
      for (const summary of summaries) {
        const document = await repository.loadPage(summary.id);
        if (!document) {
          this.lastError = 'Page not found';
          return null;
        }
        const entry: PagesBackupInputEntry = {
          slug: summary.slug,
          title: summary.title,
          description: summary.description,
          status: summary.status,
          page: document.page,
        };
        if (versioned?.loadDraft) {
          const draft = await versioned.loadDraft(summary.id);
          if (draft) entry.draft = draft;
        }
        const versionInfos = await repository.listVersions(summary.id);
        if (versionInfos.length > 0) {
          const versions: NonNullable<PagesBackupInputEntry['versions']> = [];
          for (const info of versionInfos) {
            const snapshot = await repository.loadVersion(summary.id, info.id);
            if (!snapshot) {
              this.lastError = 'Version snapshot not found';
              return null;
            }
            versions.push({ info, page: snapshot });
          }
          entry.versions = versions;
        }
        entries.push(entry);
      }
      return exportPagesBackupJson(entries);
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page backup error');
      return null;
    } finally {
      this.isSaving = false;
    }
  }

  async importRepositoryBackup(repository: PageRepository, backupText: string): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      const entries = importPagesBackupJson(backupText);
      const existing = await repository.listPages();
      const existingSlugs = existing.map((page) => page.slug);
      const conflicts = entries
        .filter((entry) => existingSlugs.includes(entry.slug))
        .map((entry) => entry.slug);
      if (conflicts.length > 0) {
        throw new PagesBackupInvalidError(`Backup slug is already in use: ${conflicts.join(', ')}`);
      }
      const versioned = isVersionedPageRepository(repository) ? repository : null;
      if (entries.some((entry) => entry.status === 'published') && !versioned?.publishPage) {
        throw new PagesBackupInvalidError('Published pages cannot be restored by this repository');
      }
      if (entries.some((entry) => entry.draft !== undefined) && !versioned?.saveDraft) {
        throw new PagesBackupInvalidError('Page drafts cannot be restored by this repository');
      }
      if (entries.some((entry) => (entry.versions?.length ?? 0) > 0) && !versioned?.importVersion) {
        throw new PagesBackupInvalidError(
          'Page version history cannot be restored by this repository',
        );
      }
      if (
        entries.some(
          (entry) => entry.status === 'published' && (entry.versions?.length ?? 0) > 0,
        ) &&
        (!versioned?.publishPage || !versioned?.deleteVersion || !versioned?.importVersion)
      ) {
        throw new PagesBackupInvalidError(
          'Published page history cannot be restored by this repository',
        );
      }
      const createdIds: string[] = [];
      try {
        for (const entry of entries) {
          const id = this.generatePageId();
          const input: PageWriteInput = {
            slug: entry.slug,
            title: entry.title,
            description: entry.description,
            page: entry.page,
          };
          const backupVersions = entry.versions ?? [];
          let settings: PageSettings;
          if (entry.status === 'published' && versioned?.publishPage) {
            settings = await versioned.publishPage(id, input);
            createdIds.push(settings.id);
            if (backupVersions.length > 0) {
              if (!versioned.deleteVersion || !versioned.importVersion) {
                throw new PagesBackupInvalidError(
                  'Published page history cannot be restored by this repository',
                );
              }
              const generated = await repository.listVersions(settings.id);
              const generatedVersion = generated[0];
              if (generated.length !== 1 || !generatedVersion) {
                throw new PagesBackupInvalidError(
                  'Repository returned an unexpected version history after publish',
                );
              }
              await versioned.deleteVersion(settings.id, generatedVersion.id);
              for (const version of [...backupVersions].reverse()) {
                await versioned.importVersion(settings.id, version.info, version.page);
              }
            }
          } else {
            settings = await repository.savePage(id, input);
            createdIds.push(settings.id);
            if (backupVersions.length > 0 && versioned?.importVersion) {
              for (const version of [...backupVersions].reverse()) {
                await versioned.importVersion(settings.id, version.info, version.page);
              }
            }
          }
          if (entry.draft && versioned?.saveDraft) {
            await versioned.saveDraft(settings.id, {
              slug: entry.slug,
              title: entry.title,
              description: entry.description,
              page: entry.draft,
            });
          }
        }
      } catch (err: unknown) {
        for (const id of createdIds) {
          try {
            await repository.deletePage(id);
          } catch {
            // Best-effort rollback; surface the original failure.
          }
        }
        this.pages = await repository.listPages().catch(() => this.pages);
        throw err;
      }
      this.pages = await repository.listPages();
      if (!this.currentPageId) {
        const [firstEntry] = entries;
        const firstSummary = firstEntry
          ? this.pages.find((page) => page.slug === firstEntry.slug)
          : undefined;
        if (firstSummary) {
          const document = await this.resolveRepositoryDocument(repository, firstSummary.id);
          if (document) this.applyRepositoryDocument(document);
        }
      }
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page import error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async loadRepositoryDraft(repository: PageRepository, pageId: string): Promise<boolean> {
    const versioned = isVersionedPageRepository(repository) ? repository : null;
    if (!versioned?.loadDraft) return false;
    this.isLoading = true;
    this.lastError = null;
    this.validationIssues = [];
    this.flushHistory();
    try {
      const data = await versioned.loadDraft(pageId);
      if (!data) return false;
      this.currentPage = validatePage(data);
      this.selectedBlockId = null;
      this.isDirty = false;
      this.history = [];
      this.historyIndex = -1;
      this.recordSnapshot();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown draft load error');
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  async discardRepositoryDraft(repository: PageRepository, pageId: string): Promise<boolean> {
    const versioned = isVersionedPageRepository(repository) ? repository : null;
    if (!versioned?.discardDraft) return false;
    this.isSaving = true;
    this.beginPersist();
    try {
      await versioned.discardDraft(pageId);
      if (this.currentPageId === pageId) {
        const document = await repository.loadPage(pageId);
        if (document) {
          this.applyRepositoryDocument(document);
        }
      }
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown draft discard error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  async loadRepositoryVersions(repository: PageRepository, pageId: string): Promise<void> {
    this.isLoadingVersions = true;
    try {
      this.versions = await repository.listVersions(pageId);
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version history error');
    } finally {
      this.isLoadingVersions = false;
    }
  }

  async restoreRepositoryVersion(
    repository: PageRepository,
    pageId: string,
    versionId: string,
  ): Promise<boolean> {
    try {
      const data = await repository.loadVersion(pageId, versionId);
      if (!data) return false;
      this.currentPage = validatePage(data);
      this.selectedBlockId = null;
      this.isDirty = true;
      this.recordSnapshot();
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown restore error');
      return false;
    }
  }

  async compareRepositoryVersion(
    repository: PageRepository,
    pageId: string,
    versionId: string,
  ): Promise<PageDiff | null> {
    try {
      const data = await repository.loadVersion(pageId, versionId);
      if (!data) return null;
      return diffPageVersions(validatePage(data), this.currentPage);
    } catch (err: unknown) {
      this.recordError(err, 'Unknown compare error');
      return null;
    }
  }

  async deleteRepositoryVersion(
    repository: VersionedPageRepository,
    pageId: string,
    versionId: string,
  ): Promise<boolean> {
    if (!repository.deleteVersion) return false;
    try {
      await repository.deleteVersion(pageId, versionId);
      await this.loadRepositoryVersions(repository, pageId);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version delete error');
      return false;
    }
  }

  async renameRepositoryVersion(
    repository: VersionedPageRepository,
    pageId: string,
    versionId: string,
    label: string,
  ): Promise<boolean> {
    if (!repository.renameVersion) return false;
    try {
      await repository.renameVersion(pageId, versionId, label);
      await this.loadRepositoryVersions(repository, pageId);
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown version rename error');
      return false;
    }
  }

  async deleteRepositoryPage(repository: PageRepository, id: string): Promise<boolean> {
    this.isSaving = true;
    this.beginPersist();
    try {
      await repository.deletePage(id);
      this.pages = this.pages.filter((page) => page.id !== id);
      if (this.currentPageId === id) {
        const next = this.pages[0];
        if (next) {
          const document = await this.resolveRepositoryDocument(repository, next.id);
          if (!document) {
            this.lastError = 'Page not found';
            return false;
          }
          this.applyRepositoryDocument(document);
        } else {
          this.currentPage = createDefaultPage(createDefaultSettings());
          this.currentPageId = null;
          this.pageSettings = null;
          this.selectedBlockId = null;
          this.history = [];
          this.historyIndex = -1;
          this.isDirty = false;
          this.recordSnapshot();
        }
      }
      return true;
    } catch (err: unknown) {
      this.recordError(err, 'Unknown page delete error');
      return false;
    } finally {
      this.isSaving = false;
    }
  }
}

export const editorStore = new EditorStore();

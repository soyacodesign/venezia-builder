// core/history/pageDiff.ts
import type { Block } from '../types/block.js';
import type { SavedPage } from '../types/page.js';
import { flattenBlocks } from '../page/flattenBlocks.js';

export type PageDiffArea = 'type' | 'content' | 'styles' | 'responsive' | 'advanced' | 'order';

export type PageBlockChangeKind = 'added' | 'removed' | 'modified' | 'moved';

export interface PageBlockDiff {
  id: string;
  type: string;
  kind: PageBlockChangeKind;
  areas: PageDiffArea[];
  contentFields: string[];
}

export interface PageDiff {
  blocks: PageBlockDiff[];
  added: number;
  removed: number;
  modified: number;
  moved: number;
  seoChanged: boolean;
  settingsChanged: boolean;
  hasChanges: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Deep equality where missing properties and explicit `undefined` values are
 * treated as equivalent, matching JSON persistence in storage adapters.
 */
export function valuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
      return false;
    }
    return left.every((value, index) => valuesEqual(value, right[index]));
  }

  if (isRecord(left) && isRecord(right)) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    for (const key of keys) {
      const leftValue = left[key];
      const rightValue = right[key];
      if (leftValue === undefined && rightValue === undefined) continue;
      if (!valuesEqual(leftValue, rightValue)) return false;
    }
    return true;
  }

  return false;
}

function changedContentFields(
  previousContent: Record<string, unknown>,
  currentContent: Record<string, unknown>,
): string[] {
  const keys = new Set([...Object.keys(previousContent), ...Object.keys(currentContent)]);
  return [...keys].filter((key) => !valuesEqual(previousContent[key], currentContent[key])).sort();
}

/**
 * Compares a published version (base) with the current editor page.
 * Changes are expressed from the version's point of view: a block present in
 * the current page is `added`, and a block missing from it is `removed`.
 */
export function diffPageVersions(base: SavedPage, current: SavedPage): PageDiff {
  const baseBlocks = flattenBlocks(base.blocks);
  const currentBlocks = flattenBlocks(current.blocks);
  const baseById = new Map<string, Block>(baseBlocks.map((block) => [block.id, block]));
  const currentById = new Map<string, Block>(currentBlocks.map((block) => [block.id, block]));

  const baseCommonIds = baseBlocks
    .filter((block) => currentById.has(block.id))
    .map((block) => block.id);
  const currentCommonIds = currentBlocks
    .filter((block) => baseById.has(block.id))
    .map((block) => block.id);
  const baseOrderIndex = new Map(baseCommonIds.map((id, index) => [id, index]));
  const orderChanged = new Set<string>();
  if (baseCommonIds.some((id, index) => currentCommonIds[index] !== id)) {
    currentCommonIds.forEach((id, index) => {
      if (baseOrderIndex.get(id) !== index) orderChanged.add(id);
    });
  }

  const blocks: PageBlockDiff[] = [];
  let added = 0;
  let removed = 0;
  let modified = 0;
  let moved = 0;

  for (const block of currentBlocks) {
    const previous = baseById.get(block.id);
    if (!previous) {
      added += 1;
      blocks.push({
        id: block.id,
        type: block.type,
        kind: 'added',
        areas: [],
        contentFields: [],
      });
      continue;
    }

    const areas: PageDiffArea[] = [];
    if (previous.type !== block.type) areas.push('type');
    if (!valuesEqual(previous.content, block.content)) areas.push('content');
    if (!valuesEqual(previous.styles, block.styles)) areas.push('styles');
    if (!valuesEqual(previous.responsive, block.responsive)) areas.push('responsive');
    if (!valuesEqual(previous.advanced, block.advanced)) areas.push('advanced');
    if (orderChanged.has(block.id)) areas.push('order');

    if (areas.length === 0) continue;

    const onlyMoved = areas.length === 1 && areas[0] === 'order';
    if (onlyMoved) moved += 1;
    else modified += 1;

    blocks.push({
      id: block.id,
      type: block.type,
      kind: onlyMoved ? 'moved' : 'modified',
      areas,
      contentFields: areas.includes('content')
        ? changedContentFields(previous.content, block.content)
        : [],
    });
  }

  for (const block of baseBlocks) {
    if (currentById.has(block.id)) continue;
    removed += 1;
    blocks.push({
      id: block.id,
      type: block.type,
      kind: 'removed',
      areas: [],
      contentFields: [],
    });
  }

  const seoChanged = !valuesEqual(base.seo, current.seo);
  const settingsChanged = !valuesEqual(base.globalSettings, current.globalSettings);

  return {
    blocks,
    added,
    removed,
    modified,
    moved,
    seoChanged,
    settingsChanged,
    hasChanges: blocks.length > 0 || seoChanged || settingsChanged,
  };
}

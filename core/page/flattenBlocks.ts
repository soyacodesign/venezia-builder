// core/page/flattenBlocks.ts
import type { Block } from '../types/block.js';

/** Depth-first flatten of a block tree in document order. */
export function flattenBlocks(blocks: Block[]): Block[] {
  const flat: Block[] = [];
  for (const block of blocks) {
    flat.push(block);
    if (block.children && block.children.length > 0) {
      flat.push(...flattenBlocks(block.children));
    }
  }
  return flat;
}

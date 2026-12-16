// core/limits.ts
// Shared page tree limits. With real Elementor-style nested row/column layouts,
// containers can legitimately nest deeper than the original flat 3-level limit.
export const MAX_BLOCK_DEPTH = 5;
export const MAX_TOTAL_BLOCKS = 200;
export const MAX_CHILDREN_PER_CONTAINER = 50;

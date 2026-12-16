// core/blocks/container/presets.ts
// Classic Elementor-style container structure presets. Each preset turns an
// empty container into a row with column containers using percentage widths.

export interface ContainerPreset {
  readonly id: string;
  readonly widths: readonly number[];
}

export const CONTAINER_PRESETS: readonly ContainerPreset[] = [
  { id: 'single', widths: [100] },
  { id: 'two-equal', widths: [50, 50] },
  { id: 'two-33-67', widths: [33.333333, 66.666667] },
  { id: 'two-67-33', widths: [66.666667, 33.333333] },
  { id: 'two-25-75', widths: [25, 75] },
  { id: 'two-75-25', widths: [75, 25] },
  { id: 'three-equal', widths: [33.333333, 33.333333, 33.333333] },
  { id: 'four-equal', widths: [25, 25, 25, 25] },
] as const;

export function normalizeContainerWidths(widths: readonly number[]): string[] | null {
  if (widths.length === 0) return null;

  let total = 0;
  const result: string[] = [];
  for (const width of widths) {
    if (!Number.isFinite(width) || width <= 0 || width > 100) return null;
    total += width;
    result.push(`${Number(width.toFixed(6))}%`);
  }

  if (total > 100.000001) return null;
  return result;
}

import { describe, expect, it } from 'vitest';
import { CONTAINER_PRESETS, normalizeContainerWidths } from './presets';

describe('container structure presets', () => {
  it('formats valid percentage widths and rejects unsafe values', () => {
    expect(normalizeContainerWidths([50, 50])).toEqual(['50%', '50%']);
    expect(normalizeContainerWidths([33.333333, 66.666667])).toEqual(['33.333333%', '66.666667%']);
    expect(normalizeContainerWidths([])).toBeNull();
    expect(normalizeContainerWidths([0, 100])).toBeNull();
    expect(normalizeContainerWidths([60, 60])).toBeNull();
    expect(normalizeContainerWidths([Number.NaN])).toBeNull();
    expect(normalizeContainerWidths([Number.POSITIVE_INFINITY])).toBeNull();
  });

  it('defines presets that all sum to 100 percent', () => {
    expect(CONTAINER_PRESETS.length).toBeGreaterThanOrEqual(6);
    for (const preset of CONTAINER_PRESETS) {
      const total = preset.widths.reduce((sum, width) => sum + width, 0);
      expect(total).toBeCloseTo(100, 4);
    }
  });
});

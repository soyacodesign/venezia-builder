import { describe, it, expect } from 'vitest';
import { resolveHeadingLevel } from './headingLevel';

describe('svelte/blocks/headingLevel', () => {
  it('accepts integer levels between 1 and 6', () => {
    expect(resolveHeadingLevel(1, 2)).toBe(1);
    expect(resolveHeadingLevel(2, 1)).toBe(2);
    expect(resolveHeadingLevel(3, 2)).toBe(3);
    expect(resolveHeadingLevel(4, 2)).toBe(4);
    expect(resolveHeadingLevel(5, 2)).toBe(5);
    expect(resolveHeadingLevel(6, 2)).toBe(6);
  });

  it('uses fallback when value is undefined or null', () => {
    expect(resolveHeadingLevel(undefined, 2)).toBe(2);
    expect(resolveHeadingLevel(null, 1)).toBe(1);
  });

  it('uses fallback when value is out of range 1..6', () => {
    expect(resolveHeadingLevel(0, 2)).toBe(2);
    expect(resolveHeadingLevel(7, 2)).toBe(2);
    expect(resolveHeadingLevel(-1, 1)).toBe(1);
  });

  it('uses fallback when value is non-integer or wrong type', () => {
    expect(resolveHeadingLevel(2.5, 2)).toBe(2);
    expect(resolveHeadingLevel('2', 2)).toBe(2);
    expect(resolveHeadingLevel({}, 2)).toBe(2);
    expect(resolveHeadingLevel([], 2)).toBe(2);
    expect(resolveHeadingLevel(NaN, 2)).toBe(2);
  });
});

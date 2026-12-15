import { describe, it, expect } from 'vitest';
import { advancedClasses } from './advancedClasses';

describe('svelte/blocks/advancedClasses', () => {
  it('returns an empty string without advanced props', () => {
    expect(advancedClasses()).toBe('');
    expect(advancedClasses({})).toBe('');
  });

  it('includes custom class, visibility and animation classes', () => {
    expect(
      advancedClasses({
        customClass: 'mine',
        visibility: { hideOnTablet: true, hideOnMobile: true },
        animation: 'fade-up',
      }),
    ).toBe('mine sb-hide-tablet sb-hide-mobile sb-anim-fade-up');

    expect(advancedClasses({ animation: 'fade-in' })).toBe('sb-anim-fade-in');
  });
});

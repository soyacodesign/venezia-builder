import type { AdvancedProps } from '../../core/types/styles';

export function advancedClasses(advanced?: AdvancedProps): string {
  const classes: string[] = [];
  if (advanced?.customClass) classes.push(advanced.customClass);
  if (advanced?.visibility?.hideOnTablet) classes.push('sb-hide-tablet');
  if (advanced?.visibility?.hideOnMobile) classes.push('sb-hide-mobile');
  if (advanced?.animation === 'fade-in') classes.push('sb-anim-fade-in');
  if (advanced?.animation === 'fade-up') classes.push('sb-anim-fade-up');
  return classes.join(' ');
}

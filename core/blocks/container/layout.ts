// core/blocks/container/layout.ts
import { isCssLength } from '../../security/cssValues.js';

export const CONTAINER_DIRECTIONS = ['column', 'row', 'row-reverse', 'column-reverse'] as const;
export const CONTAINER_CONTENT_WIDTHS = ['boxed', 'full'] as const;
export const CONTAINER_WRAPS = ['nowrap', 'wrap'] as const;
export const CONTAINER_JUSTIFY_CONTENT = [
  'flex-start',
  'center',
  'flex-end',
  'space-between',
  'space-around',
  'space-evenly',
] as const;
export const CONTAINER_ALIGN_ITEMS = ['flex-start', 'center', 'flex-end', 'stretch'] as const;
export const CONTAINER_ALIGN_CONTENT = [
  'flex-start',
  'center',
  'flex-end',
  'space-between',
  'space-around',
  'space-evenly',
  'stretch',
] as const;

export type ContainerDirection = (typeof CONTAINER_DIRECTIONS)[number];
export type ContainerContentWidth = (typeof CONTAINER_CONTENT_WIDTHS)[number];
export type ContainerWrap = (typeof CONTAINER_WRAPS)[number];
export type ContainerJustifyContent = (typeof CONTAINER_JUSTIFY_CONTENT)[number];
export type ContainerAlignItems = (typeof CONTAINER_ALIGN_ITEMS)[number];
export type ContainerAlignContent = (typeof CONTAINER_ALIGN_CONTENT)[number];
export type ContainerDevice = 'desktop' | 'tablet' | 'mobile';

export interface ResolvedContainerLayout {
  direction: ContainerDirection;
  contentWidth: ContainerContentWidth;
  width: string;
  minHeight?: string;
  justifyContent?: ContainerJustifyContent;
  alignItems?: ContainerAlignItems;
  alignContent?: ContainerAlignContent;
  gapRow?: string;
  gapColumn?: string;
  wrap?: ContainerWrap;
}

export interface ContainerLayoutOverrides {
  direction?: ContainerDirection;
  contentWidth?: ContainerContentWidth;
  width?: string;
  minHeight?: string;
  justifyContent?: ContainerJustifyContent;
  alignItems?: ContainerAlignItems;
  alignContent?: ContainerAlignContent;
  gapRow?: string;
  gapColumn?: string;
  wrap?: ContainerWrap;
}

function isAllowed<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function optionalLength(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 32 && isCssLength(value) ? value : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function resolveBaseLayout(content: Record<string, unknown>): ResolvedContainerLayout {
  const rawWidth = content['width'];
  const width =
    typeof rawWidth === 'string' && rawWidth.length <= 32 && isCssLength(rawWidth)
      ? rawWidth
      : '100%';
  const minHeight = optionalLength(content['minHeight']);
  const gapRow = optionalLength(content['gapRow']);
  const gapColumn = optionalLength(content['gapColumn']);
  return {
    direction: isAllowed(CONTAINER_DIRECTIONS, content['direction'])
      ? content['direction']
      : 'column',
    contentWidth: isAllowed(CONTAINER_CONTENT_WIDTHS, content['contentWidth'])
      ? content['contentWidth']
      : 'boxed',
    width,
    ...(minHeight !== undefined ? { minHeight } : {}),
    ...(isAllowed(CONTAINER_JUSTIFY_CONTENT, content['justifyContent'])
      ? { justifyContent: content['justifyContent'] }
      : {}),
    ...(isAllowed(CONTAINER_ALIGN_ITEMS, content['alignItems'])
      ? { alignItems: content['alignItems'] }
      : {}),
    ...(isAllowed(CONTAINER_ALIGN_CONTENT, content['alignContent'])
      ? { alignContent: content['alignContent'] }
      : {}),
    ...(gapRow !== undefined ? { gapRow } : {}),
    ...(gapColumn !== undefined ? { gapColumn } : {}),
    ...(isAllowed(CONTAINER_WRAPS, content['wrap']) ? { wrap: content['wrap'] } : {}),
  };
}

function applyOverride(
  base: ResolvedContainerLayout,
  override: Record<string, unknown>,
): ResolvedContainerLayout {
  const next: ResolvedContainerLayout = { ...base };

  if (isAllowed(CONTAINER_DIRECTIONS, override['direction'])) {
    next.direction = override['direction'];
  }
  if (isAllowed(CONTAINER_CONTENT_WIDTHS, override['contentWidth'])) {
    next.contentWidth = override['contentWidth'];
  }
  const width = optionalLength(override['width']);
  if (width !== undefined) next.width = width;

  const minHeight = optionalLength(override['minHeight']);
  if (minHeight !== undefined) next.minHeight = minHeight;

  if (isAllowed(CONTAINER_JUSTIFY_CONTENT, override['justifyContent'])) {
    next.justifyContent = override['justifyContent'];
  }
  if (isAllowed(CONTAINER_ALIGN_ITEMS, override['alignItems'])) {
    next.alignItems = override['alignItems'];
  }
  if (isAllowed(CONTAINER_ALIGN_CONTENT, override['alignContent'])) {
    next.alignContent = override['alignContent'];
  }
  const gapRow = optionalLength(override['gapRow']);
  if (gapRow !== undefined) next.gapRow = gapRow;
  const gapColumn = optionalLength(override['gapColumn']);
  if (gapColumn !== undefined) next.gapColumn = gapColumn;

  if (isAllowed(CONTAINER_WRAPS, override['wrap'])) {
    next.wrap = override['wrap'];
  }
  return next;
}

function responsiveOverride(
  content: Record<string, unknown>,
  device: 'tablet' | 'mobile',
): Record<string, unknown> | null {
  const responsive = asRecord(content['responsive']);
  if (!responsive) return null;
  return asRecord(responsive[device]);
}

export function resolveContainerLayout(
  content: Record<string, unknown>,
  device: ContainerDevice = 'desktop',
): ResolvedContainerLayout {
  let layout = resolveBaseLayout(content);
  if (device === 'desktop') return layout;

  const tablet = responsiveOverride(content, 'tablet');
  if (tablet) layout = applyOverride(layout, tablet);
  if (device === 'tablet') return layout;

  const mobile = responsiveOverride(content, 'mobile');
  if (mobile) layout = applyOverride(layout, mobile);
  return layout;
}

export function resolveMobileCollapsedLayout(
  content: Record<string, unknown>,
): ResolvedContainerLayout {
  const tabletLayout = resolveContainerLayout(content, 'tablet');
  const collapsed: ResolvedContainerLayout = {
    ...tabletLayout,
    width: '100%',
    wrap: 'wrap',
  };
  const mobile = responsiveOverride(content, 'mobile');
  return mobile ? applyOverride(collapsed, mobile) : collapsed;
}

export function hasResponsiveContainerLayout(content: Record<string, unknown>): boolean {
  const responsive = asRecord(content['responsive']);
  if (!responsive) return false;
  const tablet = asRecord(responsive['tablet']);
  const mobile = asRecord(responsive['mobile']);
  return Boolean(
    (tablet && Object.keys(tablet).length > 0) || (mobile && Object.keys(mobile).length > 0),
  );
}

export function resolveContainerDirection(
  content: Record<string, unknown>,
  device: ContainerDevice = 'desktop',
): ContainerDirection {
  return resolveContainerLayout(content, device).direction;
}

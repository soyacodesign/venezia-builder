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

function isAllowed<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function optionalLength(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 32 && isCssLength(value) ? value : undefined;
}

export function resolveContainerLayout(content: Record<string, unknown>): ResolvedContainerLayout {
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

export function resolveContainerDirection(content: Record<string, unknown>): ContainerDirection {
  return resolveContainerLayout(content).direction;
}

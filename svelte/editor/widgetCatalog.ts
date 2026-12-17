import * as icons from '@lucide/svelte';
import type { Component } from 'svelte';
import { getBlockSchema } from '../../core/blocks/registry';
import { BLOCK_TYPES, type BlockSchema } from '../../core/types/schema';
import type { MessageKey } from '../i18n/messages';
import { translateBlockLabel, translateCategory } from '../i18n/schemaLabels';

export interface PaletteGroup {
  id: string;
  labelKey: MessageKey;
  types: string[];
}

export const PALETTE_GROUPS: PaletteGroup[] = [
  {
    id: 'layout',
    labelKey: 'blockPalette.group.layout',
    types: ['container'],
  },
  {
    id: 'basic',
    labelKey: 'blockPalette.group.basic',
    types: [
      'heading',
      'text',
      'button',
      'image',
      'divider',
      'spacer',
      'icon_box',
      'icon',
      'icon_list',
      'image_box',
      'social_icons',
      'star_rating',
      'alert',
      'progress',
      'cta',
      'navbar',
    ],
  },
  {
    id: 'content',
    labelKey: 'blockPalette.group.content',
    types: [
      'hero',
      'features',
      'columns',
      'faq',
      'tabs',
      'toggle',
      'testimonials',
      'plans',
      'schedules',
      'contact_info',
      'stats',
      'team',
    ],
  },
  {
    id: 'media',
    labelKey: 'blockPalette.group.media',
    types: ['gallery', 'carousel', 'video', 'audio', 'map'],
  },
  { id: 'form', labelKey: 'blockPalette.group.form', types: ['lead_form'] },
];

export const DEFAULT_OPEN_GROUPS: Record<string, boolean> = {
  layout: true,
  basic: true,
  content: false,
  media: false,
  form: false,
};

export const widgetIcons: Record<string, Component> = {
  'layout-template': icons.LayoutTemplate as unknown as Component,
  star: icons.Star as unknown as Component,
  'help-circle': icons.CircleQuestionMark as unknown as Component,
  'message-square': icons.MessageSquare as unknown as Component,
  'credit-card': icons.CreditCard as unknown as Component,
  calendar: icons.Calendar as unknown as Component,
  image: icons.Image as unknown as Component,
  'map-pin': icons.MapPin as unknown as Component,
  send: icons.Send as unknown as Component,
  heading: icons.Heading as unknown as Component,
  type: icons.Type as unknown as Component,
  'mouse-pointer': icons.MousePointer as unknown as Component,
  minus: icons.Minus as unknown as Component,
  'move-vertical': icons.MoveVertical as unknown as Component,
  menu: icons.Menu as unknown as Component,
  columns: icons.Columns2 as unknown as Component,
  box: icons.Box as unknown as Component,
  images: icons.Images as unknown as Component,
  megaphone: icons.Megaphone as unknown as Component,
  'bar-chart': icons.ChartBar as unknown as Component,
  users: icons.Users as unknown as Component,
  list: icons.List as unknown as Component,
  'panel-top': icons.PanelTop as unknown as Component,
  'list-checks': icons.ListChecks as unknown as Component,
  'circle-alert': icons.CircleAlert as unknown as Component,
  gauge: icons.Gauge as unknown as Component,
  'share-2': icons.Share2 as unknown as Component,
  video: icons.Video as unknown as Component,
  headphones: icons.Headphones as unknown as Component,
  map: icons.Map as unknown as Component,
};

export const FallbackWidgetIcon = icons.Box as unknown as Component;

export const allBlocks: BlockSchema[] = BLOCK_TYPES.map((type) => getBlockSchema(type)).filter(
  (block): block is BlockSchema => block !== undefined,
);

export const blockByType = new Map(allBlocks.map((block) => [block.type, block]));

export function normalizeCatalogText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function catalogSearchText(block: BlockSchema): string {
  return normalizeCatalogText(
    [
      block.type,
      block.label,
      translateBlockLabel(block.label),
      block.category,
      translateCategory(block.category),
    ].join(' '),
  );
}

export function filterCatalogBlocks(query: string): BlockSchema[] {
  const needle = normalizeCatalogText(query.trim());
  if (needle.length === 0) return allBlocks;
  return allBlocks.filter((block) => catalogSearchText(block).includes(needle));
}

const GROUP_BY_CATEGORY: Record<BlockSchema['category'], string> = {
  layout: 'layout',
  content: 'content',
  media: 'media',
  form: 'form',
};

/** Adds a registered pack block to the palette catalog. Returns a disposer. */
export function registerCatalogBlock(block: BlockSchema): () => void {
  if (blockByType.has(block.type)) return () => {};
  blockByType.set(block.type, block);
  allBlocks.push(block);
  const groupId = GROUP_BY_CATEGORY[block.category];
  const group = PALETTE_GROUPS.find((entry) => entry.id === groupId);
  if (group && !group.types.includes(block.type)) {
    group.types.push(block.type);
  }
  return () => {
    if (blockByType.get(block.type) !== block) return;
    blockByType.delete(block.type);
    const blockIndex = allBlocks.indexOf(block);
    if (blockIndex >= 0) allBlocks.splice(blockIndex, 1);
    if (group) {
      const typeIndex = group.types.indexOf(block.type);
      if (typeIndex >= 0) group.types.splice(typeIndex, 1);
    }
  };
}

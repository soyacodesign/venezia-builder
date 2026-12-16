// core/types/schema.ts
export type PropertyType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'url'
  | 'icon'
  | 'token-or-color'
  | 'typography'
  | 'spacing'
  | 'border'
  | 'length'
  | 'select'
  | 'boolean'
  | 'image'
  | 'richtext'
  | 'container-responsive'
  | 'repeater';

export interface ImageValue {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface PropertySchema {
  name: string;
  label: string;
  type: PropertyType;
  options?: string[];
  defaultValue?: string | number | boolean | null;
  itemFields?: Array<PropertySchema & { type: Exclude<PropertyType, 'repeater'> }>;
}

export interface BlockSchema {
  type: string;
  label: string;
  icon: string;
  category: 'layout' | 'content' | 'media' | 'form';
  properties: PropertySchema[];
  defaults: Record<string, unknown>;
  allowsChildren?: boolean;
}

export const BLOCK_TYPES = [
  'hero',
  'features',
  'plans',
  'schedules',
  'gallery',
  'testimonials',
  'lead_form',
  'contact_info',
  'faq',
  'heading',
  'text',
  'button',
  'image',
  'divider',
  'spacer',
  'navbar',
  'columns',
  'container',
  'icon_box',
  'carousel',
  'cta',
  'stats',
  'team',
  'icon_list',
  'image_box',
  'icon',
  'social_icons',
  'tabs',
  'toggle',
  'alert',
  'progress',
  'star_rating',
  'video',
  'audio',
  'map',
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];

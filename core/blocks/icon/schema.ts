// core/blocks/icon/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const iconSchema: BlockSchema = {
  type: 'icon',
  label: 'Icon',
  icon: 'star',
  category: 'content',
  properties: [
    {
      name: 'icon',
      label: 'Icon',
      type: 'icon',
      defaultValue: 'star',
    },
    {
      name: 'size',
      label: 'Size',
      type: 'select',
      options: ['sm', 'md', 'lg'],
      defaultValue: 'md',
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center', 'right'],
      defaultValue: 'center',
    },
    {
      name: 'linkLabel',
      label: 'Accessible Label',
      type: 'text',
      defaultValue: 'Feature icon',
    },
    {
      name: 'linkUrl',
      label: 'URL',
      type: 'url',
      defaultValue: 'https://example.com/feature',
    },
  ],
  defaults: {
    icon: 'star',
    size: 'md',
    align: 'center',
    linkLabel: 'Feature icon',
    linkUrl: 'https://example.com/feature',
  },
};

// core/blocks/button/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const buttonSchema: BlockSchema = {
  type: 'button',
  label: 'Button',
  icon: 'mouse-pointer',
  category: 'content',
  properties: [
    {
      name: 'label',
      label: 'Label',
      type: 'text',
      defaultValue: 'Get Started',
    },
    {
      name: 'url',
      label: 'URL',
      type: 'url',
      defaultValue: 'https://example.com/start',
    },
    {
      name: 'variant',
      label: 'Variant',
      type: 'select',
      options: ['primary', 'secondary'],
      defaultValue: 'primary',
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center', 'right'],
      defaultValue: 'left',
    },
  ],
  defaults: {
    label: 'Get Started',
    url: 'https://example.com/start',
    variant: 'primary',
    align: 'left',
  },
};

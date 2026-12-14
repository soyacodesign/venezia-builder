// core/blocks/icon_box/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const iconBoxSchema: BlockSchema = {
  type: 'icon_box',
  label: 'Icon Box',
  icon: 'star',
  category: 'content',
  properties: [
    { name: 'icon', label: 'Icon', type: 'icon', defaultValue: 'star' },
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Personal coaching',
    },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 2 },
    {
      name: 'text',
      label: 'Text',
      type: 'textarea',
      defaultValue: 'One-to-one programming built around your goals and schedule.',
    },
    {
      name: 'linkText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Learn more',
    },
    {
      name: 'linkUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: 'https://example.com/coaching',
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center'],
      defaultValue: 'left',
    },
  ],
  defaults: {
    icon: 'star',
    title: 'Personal coaching',
    headingLevel: 2,
    text: 'One-to-one programming built around your goals and schedule.',
    linkText: 'Learn more',
    linkUrl: 'https://example.com/coaching',
    align: 'left',
  },
};

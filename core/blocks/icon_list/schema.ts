// core/blocks/icon_list/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const iconListSchema: BlockSchema = {
  type: 'icon_list',
  label: 'Icon List',
  icon: 'list',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'What is included',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'subtitle',
      label: 'Section Subtitle',
      type: 'textarea',
      defaultValue: 'Everything you need to get started.',
    },
    {
      name: 'items',
      label: 'List Items',
      type: 'repeater',
      itemFields: [
        {
          name: 'icon',
          label: 'Icon',
          type: 'icon',
          defaultValue: 'check',
        },
        {
          name: 'text',
          label: 'Text',
          type: 'text',
          defaultValue: 'Access to all facilities',
        },
        {
          name: 'url',
          label: 'URL',
          type: 'url',
          defaultValue: 'https://example.com/details',
        },
      ],
    },
  ],
  defaults: {
    title: 'What is included',
    headingLevel: 2,
    subtitle: 'Everything you need to get started.',
    items: [
      {
        id: 'il-1',
        icon: 'check',
        text: 'Access to all facilities',
        url: 'https://example.com/facilities',
      },
      {
        id: 'il-2',
        icon: 'star',
        text: 'Personal training session',
        url: 'https://example.com/training',
      },
      {
        id: 'il-3',
        icon: 'heart',
        text: 'Wellness classes included',
        url: 'https://example.com/classes',
      },
    ],
  },
};

// core/blocks/columns/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const columnsSchema: BlockSchema = {
  type: 'columns',
  label: 'Columns',
  icon: 'columns',
  category: 'layout',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Everything you need',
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
      defaultValue: 'A flexible grid for services, steps or benefits.',
    },
    {
      name: 'items',
      label: 'Columns',
      type: 'repeater',
      itemFields: [
        { name: 'title', label: 'Title', type: 'text', defaultValue: 'Column title' },
        {
          name: 'text',
          label: 'Text',
          type: 'textarea',
          defaultValue: 'Column supporting text.',
        },
        { name: 'buttonText', label: 'Button Text', type: 'text', defaultValue: 'Learn more' },
        {
          name: 'buttonUrl',
          label: 'Button URL',
          type: 'url',
          defaultValue: 'https://example.com',
        },
      ],
    },
  ],
  defaults: {
    title: 'Everything you need',
    headingLevel: 2,
    subtitle: 'A flexible grid for services, steps or benefits.',
    items: [
      {
        id: 'col-1',
        title: 'Coaching',
        text: 'Personal programming with weekly check-ins.',
        buttonText: 'Learn more',
        buttonUrl: 'https://example.com/coaching',
      },
      {
        id: 'col-2',
        title: 'Classes',
        text: 'Small-group sessions for every level.',
        buttonText: 'See schedule',
        buttonUrl: 'https://example.com/classes',
      },
      {
        id: 'col-3',
        title: 'Recovery',
        text: 'Mobility, sauna and recovery tools.',
        buttonText: 'Explore',
        buttonUrl: 'https://example.com/recovery',
      },
    ],
  },
};

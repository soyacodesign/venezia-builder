// core/blocks/stats/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const statsSchema: BlockSchema = {
  type: 'stats',
  label: 'Stats',
  icon: 'bar-chart',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Results that speak for themselves',
    },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 2 },
    {
      name: 'subtitle',
      label: 'Section Subtitle',
      type: 'textarea',
      defaultValue: 'A community built on consistency and progress.',
    },
    {
      name: 'items',
      label: 'Stats Items',
      type: 'repeater',
      itemFields: [
        { name: 'value', label: 'Value', type: 'text', defaultValue: '500+' },
        { name: 'label', label: 'Label', type: 'text', defaultValue: 'Active members' },
      ],
    },
  ],
  defaults: {
    title: 'Results that speak for themselves',
    headingLevel: 2,
    subtitle: 'A community built on consistency and progress.',
    items: [
      { id: 'stat-1', value: '500+', label: 'Active members' },
      { id: 'stat-2', value: '12', label: 'Certified coaches' },
      { id: 'stat-3', value: '98%', label: 'Member retention' },
    ],
  },
};

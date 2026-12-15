// core/blocks/toggle/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const toggleSchema: BlockSchema = {
  type: 'toggle',
  label: 'Toggle',
  icon: 'list-checks',
  category: 'content',
  properties: [
    {
      name: 'openFirst',
      label: 'Open First Item',
      type: 'boolean',
      defaultValue: false,
    },
    {
      name: 'items',
      label: 'Toggle Items',
      type: 'repeater',
      itemFields: [
        {
          name: 'title',
          label: 'Title',
          type: 'text',
          defaultValue: 'What should I bring?',
        },
        {
          name: 'content',
          label: 'Content',
          type: 'textarea',
          defaultValue: 'Comfortable clothing, a water bottle and indoor training shoes.',
        },
      ],
    },
  ],
  defaults: {
    openFirst: false,
    items: [
      {
        id: 'toggle-1',
        title: 'What should I bring?',
        content: 'Comfortable clothing, a water bottle and indoor training shoes.',
      },
      {
        id: 'toggle-2',
        title: 'Do you offer lockers?',
        content: 'Yes, day lockers and showers are available for all members and guests.',
      },
    ],
  },
};

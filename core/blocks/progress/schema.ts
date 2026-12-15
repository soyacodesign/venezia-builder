// core/blocks/progress/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const progressSchema: BlockSchema = {
  type: 'progress',
  label: 'Progress',
  icon: 'gauge',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Campaign progress',
    },
    {
      name: 'value',
      label: 'Value',
      type: 'number',
      defaultValue: 65,
    },
  ],
  defaults: {
    title: 'Campaign progress',
    value: 65,
  },
};

// core/blocks/text/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const textSchema: BlockSchema = {
  type: 'text',
  label: 'Text',
  icon: 'type',
  category: 'content',
  properties: [
    {
      name: 'text',
      label: 'Text',
      type: 'textarea',
      defaultValue: 'Write a paragraph of supporting copy for this section.',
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
    text: 'Write a paragraph of supporting copy for this section.',
    align: 'left',
  },
};

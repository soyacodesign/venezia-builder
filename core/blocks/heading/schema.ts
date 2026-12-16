// core/blocks/heading/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const headingSchema: BlockSchema = {
  type: 'heading',
  label: 'Heading',
  icon: 'heading',
  category: 'content',
  properties: [
    {
      name: 'text',
      label: 'Title',
      type: 'textarea',
      defaultValue: 'A clear section heading',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'link',
      label: 'Link',
      type: 'url',
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center', 'right'],
      defaultValue: 'left',
    },
  ],
  defaults: { text: 'A clear section heading', headingLevel: 2, align: 'left' },
};

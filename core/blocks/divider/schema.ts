// core/blocks/divider/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const dividerSchema: BlockSchema = {
  type: 'divider',
  label: 'Divider',
  icon: 'minus',
  category: 'layout',
  properties: [
    {
      name: 'style',
      label: 'Style',
      type: 'select',
      options: ['solid', 'dashed', 'dotted'],
      defaultValue: 'solid',
    },
  ],
  defaults: { style: 'solid' },
};

// core/blocks/spacer/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const spacerSchema: BlockSchema = {
  type: 'spacer',
  label: 'Spacer',
  icon: 'move-vertical',
  category: 'layout',
  properties: [
    {
      name: 'size',
      label: 'Size',
      type: 'select',
      options: ['sm', 'md', 'lg'],
      defaultValue: 'md',
    },
  ],
  defaults: { size: 'md' },
};

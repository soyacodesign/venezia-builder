// core/blocks/container/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const containerSchema: BlockSchema = {
  type: 'container',
  label: 'Container',
  icon: 'box',
  category: 'layout',
  properties: [],
  defaults: {},
  allowsChildren: true,
};

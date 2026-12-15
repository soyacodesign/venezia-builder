// core/blocks/alert/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const alertSchema: BlockSchema = {
  type: 'alert',
  label: 'Alert',
  icon: 'circle-alert',
  category: 'content',
  properties: [
    {
      name: 'type',
      label: 'Alert Type',
      type: 'select',
      options: ['info', 'success', 'warning', 'error'],
      defaultValue: 'info',
    },
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Heads up',
    },
    {
      name: 'text',
      label: 'Text',
      type: 'textarea',
      defaultValue: 'Registration for the next training block closes on Friday.',
    },
  ],
  defaults: {
    type: 'info',
    title: 'Heads up',
    text: 'Registration for the next training block closes on Friday.',
  },
};

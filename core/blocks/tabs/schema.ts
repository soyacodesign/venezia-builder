// core/blocks/tabs/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const tabsSchema: BlockSchema = {
  type: 'tabs',
  label: 'Tabs',
  icon: 'panel-top',
  category: 'content',
  properties: [
    {
      name: 'items',
      label: 'Tabs',
      type: 'repeater',
      itemFields: [
        {
          name: 'title',
          label: 'Title',
          type: 'text',
          defaultValue: 'Overview',
        },
        {
          name: 'content',
          label: 'Content',
          type: 'textarea',
          defaultValue: 'Share the key details for this tab.',
        },
      ],
    },
  ],
  defaults: {
    items: [
      {
        id: 'tab-1',
        title: 'Overview',
        content: 'A flexible space for every training style, from strength to recovery.',
      },
      {
        id: 'tab-2',
        title: 'Schedule',
        content:
          'Open Monday through Friday from 6:00 AM to 10:00 PM and weekends from 8:00 AM to 8:00 PM.',
      },
      {
        id: 'tab-3',
        title: 'Pricing',
        content: 'Simple monthly memberships with no long-term contracts or hidden fees.',
      },
    ],
  },
};

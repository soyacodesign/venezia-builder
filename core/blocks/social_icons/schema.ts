// core/blocks/social_icons/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const socialIconsSchema: BlockSchema = {
  type: 'social_icons',
  label: 'Social Icons',
  icon: 'share-2',
  category: 'content',
  properties: [
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center', 'right'],
      defaultValue: 'center',
    },
    {
      name: 'items',
      label: 'Social Links',
      type: 'repeater',
      itemFields: [
        {
          name: 'label',
          label: 'Label',
          type: 'text',
          defaultValue: 'Website',
        },
        {
          name: 'icon',
          label: 'Icon',
          type: 'icon',
          defaultValue: 'globe',
        },
        {
          name: 'url',
          label: 'URL',
          type: 'url',
          defaultValue: 'https://example.com',
        },
      ],
    },
  ],
  defaults: {
    align: 'center',
    items: [
      {
        id: 'social-1',
        label: 'Website',
        icon: 'globe',
        url: 'https://example.com',
      },
      {
        id: 'social-2',
        label: 'Community',
        icon: 'share-2',
        url: 'https://example.com/community',
      },
      {
        id: 'social-3',
        label: 'Chat',
        icon: 'message-circle',
        url: 'https://example.com/chat',
      },
      {
        id: 'social-4',
        label: 'Newsletter',
        icon: 'at-sign',
        url: 'https://example.com/newsletter',
      },
    ],
  },
};

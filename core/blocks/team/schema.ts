// core/blocks/team/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const teamSchema: BlockSchema = {
  type: 'team',
  label: 'Team',
  icon: 'users',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Meet the coaches',
    },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 2 },
    {
      name: 'subtitle',
      label: 'Section Subtitle',
      type: 'textarea',
      defaultValue: 'Certified professionals dedicated to your goals.',
    },
    {
      name: 'items',
      label: 'Team Members',
      type: 'repeater',
      itemFields: [
        { name: 'name', label: 'Name', type: 'text', defaultValue: 'Alex Rivera' },
        { name: 'role', label: 'Role', type: 'text', defaultValue: 'Head Coach' },
        {
          name: 'imageUrl',
          label: 'Image URL',
          type: 'url',
          defaultValue: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b',
        },
        {
          name: 'imageAlt',
          label: 'Alt Text',
          type: 'text',
          defaultValue: 'Coach portrait',
        },
        { name: 'imageWidth', label: 'Width', type: 'number', defaultValue: 800 },
        { name: 'imageHeight', label: 'Height', type: 'number', defaultValue: 800 },
      ],
    },
  ],
  defaults: {
    title: 'Meet the coaches',
    headingLevel: 2,
    subtitle: 'Certified professionals dedicated to your goals.',
    items: [
      {
        id: 'coach-1',
        name: 'Alex Rivera',
        role: 'Head Coach',
        imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b',
        imageAlt: 'Coach portrait',
        imageWidth: 800,
        imageHeight: 800,
      },
      {
        id: 'coach-2',
        name: 'Mia Chen',
        role: 'Strength Coach',
        imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438',
        imageAlt: 'Strength coach portrait',
        imageWidth: 800,
        imageHeight: 800,
      },
    ],
  },
};

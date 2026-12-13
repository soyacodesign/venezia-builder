// core/blocks/features/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const featuresSchema: BlockSchema = {
  type: 'features',
  label: 'Features',
  icon: 'star',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Why Train With Us',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'subtitle',
      label: 'Section Subtitle',
      type: 'textarea',
      defaultValue: 'Top-tier coaching, modern facilities, and an encouraging community.',
    },
    {
      name: 'items',
      label: 'Feature Items',
      type: 'repeater',
      itemFields: [
        {
          name: 'title',
          label: 'Feature Title',
          type: 'text',
          defaultValue: 'Modern Equipment',
        },
        {
          name: 'description',
          label: 'Description',
          type: 'textarea',
          defaultValue: 'State of the art gear maintained to highest safety standards.',
        },
        {
          name: 'icon',
          label: 'Icon',
          type: 'icon',
          defaultValue: 'star',
        },
      ],
    },
  ],
  defaults: {
    title: 'Why Train With Us',
    headingLevel: 2,
    subtitle: 'Top-tier coaching, modern facilities, and an encouraging community.',
    items: [
      {
        id: 'f1',
        title: 'Modern Equipment',
        description: 'State of the art gear maintained to highest safety standards.',
        icon: 'star',
      },
      {
        id: 'f2',
        title: 'Expert Coaching',
        description: 'Certified professionals dedicated to your technique and goals.',
        icon: 'check',
      },
      {
        id: 'f3',
        title: 'Supportive Community',
        description: 'Train alongside disciplined peers who keep you accountable.',
        icon: 'heart',
      },
    ],
  },
};

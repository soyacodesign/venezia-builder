// core/blocks/image_box/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const imageBoxSchema: BlockSchema = {
  type: 'image_box',
  label: 'Image Box',
  icon: 'image',
  category: 'content',
  properties: [
    {
      name: 'image',
      label: 'Image',
      type: 'image',
    },
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Train with purpose',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'text',
      label: 'Text',
      type: 'textarea',
      defaultValue: 'A welcoming space with modern equipment and coaches who know your goals.',
    },
    {
      name: 'linkText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Learn more',
    },
    {
      name: 'linkUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: 'https://example.com/learn-more',
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center'],
      defaultValue: 'left',
    },
  ],
  defaults: {
    image: {
      src: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f',
      alt: 'Cardio area with treadmills',
      width: 800,
      height: 600,
    },
    title: 'Train with purpose',
    headingLevel: 2,
    text: 'A welcoming space with modern equipment and coaches who know your goals.',
    linkText: 'Learn more',
    linkUrl: 'https://example.com/learn-more',
    align: 'left',
  },
};

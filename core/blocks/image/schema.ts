// core/blocks/image/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const imageSchema: BlockSchema = {
  type: 'image',
  label: 'Image',
  icon: 'image',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Inside the gym',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'image',
      label: 'Image',
      type: 'image',
    },
    {
      name: 'caption',
      label: 'Caption',
      type: 'text',
      defaultValue: 'Our main training floor.',
    },
  ],
  defaults: {
    title: 'Inside the gym',
    headingLevel: 2,
    image: {
      src: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
      alt: 'Weight room with racks and barbells',
      width: 1200,
      height: 800,
    },
    caption: 'Our main training floor.',
  },
};

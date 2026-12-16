// core/blocks/gallery/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const gallerySchema: BlockSchema = {
  type: 'gallery',
  label: 'Gallery',
  icon: 'image',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Our Facilities',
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
      defaultValue: 'Take a virtual tour through our modern training zones.',
    },
    {
      name: 'lightbox',
      label: 'Lightbox',
      type: 'boolean',
      defaultValue: false,
    },
    {
      name: 'images',
      label: 'Gallery Images',
      type: 'repeater',
      itemFields: [
        {
          name: 'src',
          label: 'Image URL',
          type: 'url',
          defaultValue: '',
        },
        {
          name: 'alt',
          label: 'Alt Text',
          type: 'text',
          defaultValue: '',
        },
        {
          name: 'width',
          label: 'Width',
          type: 'number',
          defaultValue: 800,
        },
        {
          name: 'height',
          label: 'Height',
          type: 'number',
          defaultValue: 600,
        },
      ],
    },
  ],
  defaults: {
    title: 'Our Facilities',
    headingLevel: 2,
    subtitle: 'Take a virtual tour through our modern training zones.',
    lightbox: false,
    images: [
      {
        id: 'g1',
        src: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
        alt: 'Weight room with barbells and racks',
        width: 800,
        height: 600,
      },
      {
        id: 'g2',
        src: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f',
        alt: 'Cardio area with treadmills',
        width: 800,
        height: 600,
      },
    ],
  },
};

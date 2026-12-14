// core/blocks/carousel/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const carouselSchema: BlockSchema = {
  type: 'carousel',
  label: 'Carousel',
  icon: 'images',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Inside our space',
    },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 2 },
    {
      name: 'subtitle',
      label: 'Section Subtitle',
      type: 'textarea',
      defaultValue: 'Swipe or scroll horizontally to explore the gym.',
    },
    {
      name: 'items',
      label: 'Slides',
      type: 'repeater',
      itemFields: [
        {
          name: 'title',
          label: 'Title',
          type: 'text',
          defaultValue: 'Training floor',
        },
        {
          name: 'text',
          label: 'Text',
          type: 'textarea',
          defaultValue: 'Space for strength and conditioning.',
        },
        {
          name: 'imageUrl',
          label: 'Image URL',
          type: 'url',
          defaultValue: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
        },
        {
          name: 'imageAlt',
          label: 'Alt Text',
          type: 'text',
          defaultValue: 'Weight room with racks and barbells',
        },
        {
          name: 'imageWidth',
          label: 'Width',
          type: 'number',
          defaultValue: 1200,
        },
        {
          name: 'imageHeight',
          label: 'Height',
          type: 'number',
          defaultValue: 800,
        },
      ],
    },
  ],
  defaults: {
    title: 'Inside our space',
    headingLevel: 2,
    subtitle: 'Swipe or scroll horizontally to explore the gym.',
    items: [
      {
        id: 'slide-1',
        title: 'Training floor',
        text: 'Space for strength and conditioning.',
        imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
        imageAlt: 'Weight room with racks and barbells',
        imageWidth: 1200,
        imageHeight: 800,
      },
      {
        id: 'slide-2',
        title: 'Cardio zone',
        text: 'Treadmills, rowers and bikes.',
        imageUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f',
        imageAlt: 'Cardio area with treadmills',
        imageWidth: 1200,
        imageHeight: 800,
      },
      {
        id: 'slide-3',
        title: 'Recovery area',
        text: 'Mobility tools and sauna access.',
        imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b',
        imageAlt: 'Coach portrait in the gym',
        imageWidth: 1200,
        imageHeight: 800,
      },
    ],
  },
};

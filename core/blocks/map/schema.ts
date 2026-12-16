// core/blocks/map/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const mapSchema: BlockSchema = {
  type: 'map',
  label: 'Map',
  icon: 'map',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Find us',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'address',
      label: 'Address',
      type: 'textarea',
      defaultValue: '123 Training Blvd, New York, NY 10001',
    },
    {
      name: 'linkText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Open in OpenStreetMap',
    },
    {
      name: 'linkUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: 'https://www.openstreetmap.org/search?query=123+Training+Blvd+New+York',
    },
  ],
  defaults: {
    title: 'Find us',
    headingLevel: 2,
    address: '123 Training Blvd, New York, NY 10001',
    linkText: 'Open in OpenStreetMap',
    linkUrl: 'https://www.openstreetmap.org/search?query=123+Training+Blvd+New+York',
  },
};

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
      name: 'source',
      label: 'Map Source',
      type: 'select',
      options: ['link', 'openstreetmap'],
      defaultValue: 'link',
    },
    {
      name: 'latitude',
      label: 'Latitude',
      type: 'text',
      defaultValue: '40.7128',
    },
    {
      name: 'longitude',
      label: 'Longitude',
      type: 'text',
      defaultValue: '-74.0060',
    },
    {
      name: 'zoom',
      label: 'Zoom',
      type: 'number',
      defaultValue: 15,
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
    source: 'link',
    latitude: '40.7128',
    longitude: '-74.0060',
    zoom: 15,
    address: '123 Training Blvd, New York, NY 10001',
    linkText: 'Open in OpenStreetMap',
    linkUrl: 'https://www.openstreetmap.org/search?query=123+Training+Blvd+New+York',
  },
};

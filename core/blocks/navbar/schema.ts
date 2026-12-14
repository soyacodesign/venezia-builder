// core/blocks/navbar/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const navbarSchema: BlockSchema = {
  type: 'navbar',
  label: 'Navbar',
  icon: 'menu',
  category: 'layout',
  properties: [
    {
      name: 'brand',
      label: 'Brand',
      type: 'text',
      defaultValue: 'Venezia Gym',
    },
    {
      name: 'links',
      label: 'Links',
      type: 'repeater',
      itemFields: [
        { name: 'label', label: 'Label', type: 'text', defaultValue: 'Home' },
        { name: 'url', label: 'URL', type: 'url', defaultValue: 'https://example.com' },
      ],
    },
    {
      name: 'ctaText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Join',
    },
    {
      name: 'ctaUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: 'https://example.com/join',
    },
    {
      name: 'sticky',
      label: 'Sticky',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  defaults: {
    brand: 'Venezia Gym',
    links: [
      { id: 'nav-1', label: 'Home', url: 'https://example.com' },
      { id: 'nav-2', label: 'Classes', url: 'https://example.com/classes' },
      { id: 'nav-3', label: 'Pricing', url: 'https://example.com/pricing' },
    ],
    ctaText: 'Join',
    ctaUrl: 'https://example.com/join',
    sticky: false,
  },
};

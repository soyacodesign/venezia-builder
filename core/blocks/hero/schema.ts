// core/blocks/hero/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const heroSchema: BlockSchema = {
  type: 'hero',
  label: 'Hero',
  icon: 'layout-template',
  category: 'layout',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Build Beautiful High-Performance Pages',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 1,
    },
    {
      name: 'subtitle',
      label: 'Subtitle',
      type: 'textarea',
      defaultValue:
        'Visual page builder compiling to semantic HTML + minimal CSS with 0 KB JavaScript.',
    },
    {
      name: 'ctaText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Get Started',
    },
    {
      name: 'ctaUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: '#get-started',
    },
  ],
  defaults: {
    title: 'Build Beautiful High-Performance Pages',
    headingLevel: 1,
    subtitle: 'Visual page builder compiling to semantic HTML + minimal CSS with 0 KB JavaScript.',
    ctaText: 'Get Started',
    ctaUrl: '#get-started',
  },
};

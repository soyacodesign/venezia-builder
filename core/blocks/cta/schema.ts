// core/blocks/cta/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const ctaSchema: BlockSchema = {
  type: 'cta',
  label: 'CTA / Banner',
  icon: 'megaphone',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Ready to start training?',
    },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 2 },
    {
      name: 'subtitle',
      label: 'Subtitle',
      type: 'textarea',
      defaultValue: 'Join today and get your first week free.',
    },
    {
      name: 'ctaText',
      label: 'Button Text',
      type: 'text',
      defaultValue: 'Join Now',
    },
    {
      name: 'ctaUrl',
      label: 'Button URL',
      type: 'url',
      defaultValue: 'https://example.com/join',
    },
  ],
  defaults: {
    title: 'Ready to start training?',
    headingLevel: 2,
    subtitle: 'Join today and get your first week free.',
    ctaText: 'Join Now',
    ctaUrl: 'https://example.com/join',
  },
};

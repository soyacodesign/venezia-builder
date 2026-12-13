// core/blocks/testimonials/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const testimonialsSchema: BlockSchema = {
  type: 'testimonials',
  label: 'Testimonials',
  icon: 'message-square',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'What Our Members Say',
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
      defaultValue: 'Real results from real people in our community.',
    },
    {
      name: 'items',
      label: 'Testimonial Cards',
      type: 'repeater',
      itemFields: [
        {
          name: 'quote',
          label: 'Quote',
          type: 'textarea',
          defaultValue: 'Joining this community completely changed my fitness journey.',
        },
        {
          name: 'author',
          label: 'Author Name',
          type: 'text',
          defaultValue: 'Alex Morgan',
        },
        {
          name: 'role',
          label: 'Role / Subtitle',
          type: 'text',
          defaultValue: 'Member for 2 years',
        },
      ],
    },
  ],
  defaults: {
    title: 'What Our Members Say',
    headingLevel: 2,
    subtitle: 'Real results from real people in our community.',
    items: [
      {
        id: 't1',
        quote:
          'Joining this community completely changed my fitness journey. The coaches care about real progress.',
        author: 'Alex Morgan',
        role: 'Member for 2 years',
      },
      {
        id: 't2',
        quote:
          'The facility is immaculate, modern, and has everything you need for serious strength training.',
        author: 'David Chen',
        role: 'Competitive Athlete',
      },
    ],
  },
};

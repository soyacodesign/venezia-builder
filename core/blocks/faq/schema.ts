// core/blocks/faq/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const faqSchema: BlockSchema = {
  type: 'faq',
  label: 'FAQ',
  icon: 'help-circle',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Frequently Asked Questions',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'subtitle',
      label: 'Subtitle',
      type: 'textarea',
      defaultValue: 'Find answers to common questions about our facilities and memberships.',
    },
    {
      name: 'items',
      label: 'Questions & Answers',
      type: 'repeater',
      itemFields: [
        {
          name: 'question',
          label: 'Question',
          type: 'text',
          defaultValue: 'What are your opening hours?',
        },
        {
          name: 'answer',
          label: 'Answer',
          type: 'richtext',
          defaultValue: null,
        },
      ],
    },
  ],
  defaults: {
    title: 'Frequently Asked Questions',
    headingLevel: 2,
    subtitle: 'Find answers to common questions about our facilities and memberships.',
    items: [
      {
        id: 'faq-1',
        question: 'What are your opening hours?',
        answer: {
          type: 'paragraph',
          children: [
            {
              text: 'We are open Monday through Friday from 6:00 AM to 10:00 PM, and weekends from 8:00 AM to 8:00 PM.',
            },
          ],
        },
      },
      {
        id: 'faq-2',
        question: 'Do you offer a free trial pass?',
        answer: {
          type: 'paragraph',
          children: [
            { text: 'Yes, first-time visitors can register for a ' },
            { text: 'free one-day trial pass', bold: true },
            { text: ' at the front desk.' },
          ],
        },
      },
    ],
  },
};

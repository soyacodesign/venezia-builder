// core/blocks/plans/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const plansSchema: BlockSchema = {
  type: 'plans',
  label: 'Pricing Plans',
  icon: 'credit-card',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Membership Options',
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
      defaultValue: 'Flexible plans designed for your commitment level.',
    },
    {
      name: 'items',
      label: 'Plans',
      type: 'repeater',
      itemFields: [
        {
          name: 'name',
          label: 'Plan Name',
          type: 'text',
          defaultValue: 'Standard Pass',
        },
        {
          name: 'price',
          label: 'Price',
          type: 'text',
          defaultValue: '$49',
        },
        {
          name: 'period',
          label: 'Billing Period',
          type: 'text',
          defaultValue: '/month',
        },
        {
          name: 'features',
          label: 'Feature Highlights',
          type: 'textarea',
          defaultValue: 'Full gym access\nLocker room access\nFree WiFi',
        },
        {
          name: 'ctaText',
          label: 'Button Text',
          type: 'text',
          defaultValue: 'Choose Plan',
        },
        {
          name: 'ctaUrl',
          label: 'Button URL',
          type: 'url',
          defaultValue: 'https://example.com/checkout',
        },
        {
          name: 'highlighted',
          label: 'Highlight Plan',
          type: 'boolean',
          defaultValue: false,
        },
      ],
    },
  ],
  defaults: {
    title: 'Membership Options',
    headingLevel: 2,
    subtitle: 'Flexible plans designed for your commitment level.',
    items: [
      {
        id: 'p1',
        name: 'Basic Access',
        price: '$39',
        period: '/month',
        features: ['Full gym access', 'Locker room access'],
        ctaText: 'Get Started',
        ctaUrl: 'https://example.com/checkout/basic',
        highlighted: false,
      },
      {
        id: 'p2',
        name: 'Pro Athlete',
        price: '$79',
        period: '/month',
        features: ['All Basic features', 'Unlimited coaching sessions', 'Recovery zone access'],
        ctaText: 'Join Pro',
        ctaUrl: 'https://example.com/checkout/pro',
        highlighted: true,
      },
    ],
  },
};

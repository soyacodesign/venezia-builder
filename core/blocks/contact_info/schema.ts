// core/blocks/contact_info/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const contactInfoSchema: BlockSchema = {
  type: 'contact_info',
  label: 'Contact Info',
  icon: 'map-pin',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Contact & Location',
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
      defaultValue: 'Get in touch with our team or visit our facility.',
    },
    {
      name: 'name',
      label: 'Business Name',
      type: 'text',
      defaultValue: 'Venezia Fitness Club',
    },
    {
      name: 'address',
      label: 'Address',
      type: 'text',
      defaultValue: '123 Training Blvd, New York, NY 10001',
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'text',
      defaultValue: '+1 (555) 234-5678',
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'text',
      defaultValue: 'hello@veneziafitness.com',
    },
    {
      name: 'hours',
      label: 'Opening Hours',
      type: 'repeater',
      itemFields: [
        {
          name: 'days',
          label: 'Days',
          type: 'text',
          defaultValue: 'Monday,Tuesday,Wednesday,Thursday,Friday',
        },
        {
          name: 'opens',
          label: 'Opens At',
          type: 'text',
          defaultValue: '06:00',
        },
        {
          name: 'closes',
          label: 'Closes At',
          type: 'text',
          defaultValue: '22:00',
        },
      ],
    },
  ],
  defaults: {
    title: 'Contact & Location',
    headingLevel: 2,
    subtitle: 'Get in touch with our team or visit our facility.',
    name: 'Venezia Fitness Club',
    address: '123 Training Blvd, New York, NY 10001',
    phone: '+1 (555) 234-5678',
    email: 'hello@veneziafitness.com',
    hours: [
      {
        id: 'h1',
        days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '06:00',
        closes: '22:00',
      },
      {
        id: 'h2',
        days: ['Saturday', 'Sunday'],
        opens: '08:00',
        closes: '20:00',
      },
    ],
  },
};

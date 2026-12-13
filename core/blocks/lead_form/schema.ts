// core/blocks/lead_form/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const leadFormSchema: BlockSchema = {
  type: 'lead_form',
  label: 'Lead Form',
  icon: 'send',
  category: 'form',
  properties: [
    {
      name: 'title',
      label: 'Form Title',
      type: 'text',
      defaultValue: 'Get in Touch',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'subtitle',
      label: 'Form Subtitle',
      type: 'textarea',
      defaultValue: 'Send us a message and our team will get back to you within 24 hours.',
    },
    {
      name: 'action',
      label: 'Form Action URL (https only)',
      type: 'url',
      defaultValue: 'https://example.com/api/contact',
    },
    {
      name: 'submitLabel',
      label: 'Submit Button Label',
      type: 'text',
      defaultValue: 'Send Message',
    },
    {
      name: 'subject',
      label: 'Subject Line',
      type: 'text',
      defaultValue: 'New Website Inquiry',
    },
    {
      name: 'redirectUrl',
      label: 'Redirect URL',
      type: 'url',
      defaultValue: 'https://example.com/thank-you',
    },
    {
      name: 'fields',
      label: 'Form Fields',
      type: 'repeater',
      itemFields: [
        {
          name: 'name',
          label: 'Field Name',
          type: 'text',
          defaultValue: 'email',
        },
        {
          name: 'label',
          label: 'Field Label',
          type: 'text',
          defaultValue: 'Your Email',
        },
        {
          name: 'type',
          label: 'Field Type (text, email, tel, textarea)',
          type: 'text',
          defaultValue: 'email',
        },
        {
          name: 'required',
          label: 'Required',
          type: 'boolean',
          defaultValue: true,
        },
      ],
    },
  ],
  defaults: {
    title: 'Get in Touch',
    headingLevel: 2,
    subtitle: 'Send us a message and our team will get back to you within 24 hours.',
    action: 'https://example.com/api/contact',
    submitLabel: 'Send Message',
    subject: 'New Website Inquiry',
    redirectUrl: 'https://example.com/thank-you',
    fields: [
      {
        id: 'f_name',
        name: 'fullName',
        label: 'Your Name',
        type: 'text',
        required: true,
      },
      {
        id: 'f_email',
        name: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
      },
      {
        id: 'f_message',
        name: 'message',
        label: 'Message',
        type: 'textarea',
        required: false,
      },
    ],
  },
};

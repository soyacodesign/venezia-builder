// core/blocks/schedules/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const schedulesSchema: BlockSchema = {
  type: 'schedules',
  label: 'Class Schedules',
  icon: 'calendar',
  category: 'content',
  properties: [
    {
      name: 'title',
      label: 'Section Title',
      type: 'text',
      defaultValue: 'Weekly Timetable',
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
      defaultValue: 'Check out our regular sessions and certified coach line-up.',
    },
    {
      name: 'items',
      label: 'Schedule Entries',
      type: 'repeater',
      itemFields: [
        {
          name: 'label',
          label: 'Class Name',
          type: 'text',
          defaultValue: 'Morning HIIT',
        },
        {
          name: 'time',
          label: 'Time Slot',
          type: 'text',
          defaultValue: '07:00 - 08:00 AM',
        },
        {
          name: 'instructor',
          label: 'Coach / Instructor',
          type: 'text',
          defaultValue: 'Coach Alex',
        },
      ],
    },
  ],
  defaults: {
    title: 'Weekly Timetable',
    headingLevel: 2,
    subtitle: 'Check out our regular sessions and certified coach line-up.',
    items: [
      {
        id: 's1',
        label: 'Morning Functional Training',
        time: '07:00 - 08:00 AM',
        instructor: 'Coach Alex',
      },
      {
        id: 's2',
        label: 'Strength & Conditioning',
        time: '06:00 - 07:15 PM',
        instructor: 'Coach Taylor',
      },
    ],
  },
};

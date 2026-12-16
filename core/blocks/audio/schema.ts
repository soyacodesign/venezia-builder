// core/blocks/audio/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const audioSchema: BlockSchema = {
  type: 'audio',
  label: 'Audio',
  icon: 'headphones',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Listen to our story',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'audioUrl',
      label: 'Audio URL',
      type: 'url',
      defaultValue: 'https://example.com/audio.mp3',
    },
    {
      name: 'captionsUrl',
      label: 'Captions URL',
      type: 'url',
      defaultValue: 'https://example.com/audio.vtt',
    },
    {
      name: 'caption',
      label: 'Caption',
      type: 'text',
      defaultValue: 'A short introduction to our space.',
    },
  ],
  defaults: {
    title: 'Listen to our story',
    headingLevel: 2,
    audioUrl: 'https://example.com/audio.mp3',
    captionsUrl: 'https://example.com/audio.vtt',
    caption: 'A short introduction to our space.',
  },
};

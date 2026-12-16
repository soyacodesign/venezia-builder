// core/blocks/video/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const videoSchema: BlockSchema = {
  type: 'video',
  label: 'Video',
  icon: 'video',
  category: 'media',
  properties: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      defaultValue: 'Watch our gym tour',
    },
    {
      name: 'headingLevel',
      label: 'Heading Level',
      type: 'number',
      defaultValue: 2,
    },
    {
      name: 'source',
      label: 'Video Source',
      type: 'select',
      options: ['file', 'youtube-nocookie', 'vimeo'],
      defaultValue: 'file',
    },
    {
      name: 'videoId',
      label: 'Video ID',
      type: 'text',
      defaultValue: '',
    },
    {
      name: 'videoUrl',
      label: 'Video URL',
      type: 'url',
      defaultValue: 'https://example.com/gym-tour.mp4',
    },
    {
      name: 'posterUrl',
      label: 'Poster URL',
      type: 'url',
      defaultValue: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
    },
    {
      name: 'captionsUrl',
      label: 'Captions URL',
      type: 'url',
      defaultValue: 'https://example.com/gym-tour.vtt',
    },
    {
      name: 'caption',
      label: 'Caption',
      type: 'text',
      defaultValue: 'Take a quick tour of the training floor.',
    },
    {
      name: 'aspectRatio',
      label: 'Aspect Ratio',
      type: 'select',
      options: ['16:9', '4:3'],
      defaultValue: '16:9',
    },
  ],
  defaults: {
    title: 'Watch our gym tour',
    headingLevel: 2,
    source: 'file',
    videoId: '',
    videoUrl: 'https://example.com/gym-tour.mp4',
    posterUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
    captionsUrl: 'https://example.com/gym-tour.vtt',
    caption: 'Take a quick tour of the training floor.',
    aspectRatio: '16:9',
  },
};

// core/blocks/star_rating/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const starRatingSchema: BlockSchema = {
  type: 'star_rating',
  label: 'Star Rating',
  icon: 'star',
  category: 'content',
  properties: [
    {
      name: 'rating',
      label: 'Rating',
      type: 'number',
      defaultValue: 5,
    },
    {
      name: 'align',
      label: 'Align',
      type: 'select',
      options: ['left', 'center', 'right'],
      defaultValue: 'center',
    },
    {
      name: 'caption',
      label: 'Caption',
      type: 'text',
      defaultValue: 'Rated 5 out of 5 by our members',
    },
  ],
  defaults: {
    rating: 5,
    align: 'center',
    caption: 'Rated 5 out of 5 by our members',
  },
};

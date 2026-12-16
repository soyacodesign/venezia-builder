// core/blocks/container/schema.ts
import type { BlockSchema } from '../../types/schema.js';

export const containerSchema: BlockSchema = {
  type: 'container',
  label: 'Container',
  icon: 'box',
  category: 'layout',
  properties: [
    {
      name: 'direction',
      label: 'Direction',
      type: 'select',
      options: ['column', 'row', 'row-reverse', 'column-reverse'],
      defaultValue: 'column',
    },
    {
      name: 'contentWidth',
      label: 'Content Width',
      type: 'select',
      options: ['boxed', 'full'],
      defaultValue: 'boxed',
    },
    {
      name: 'width',
      label: 'Width',
      type: 'length',
      defaultValue: '100%',
    },
    {
      name: 'minHeight',
      label: 'Min Height',
      type: 'length',
    },
    {
      name: 'justifyContent',
      label: 'Justify Content',
      type: 'select',
      options: [
        'flex-start',
        'center',
        'flex-end',
        'space-between',
        'space-around',
        'space-evenly',
      ],
      defaultValue: 'flex-start',
    },
    {
      name: 'alignItems',
      label: 'Align Items',
      type: 'select',
      options: ['flex-start', 'center', 'flex-end', 'stretch'],
      defaultValue: 'stretch',
    },
    {
      name: 'gapRow',
      label: 'Row Gap',
      type: 'length',
    },
    {
      name: 'gapColumn',
      label: 'Column Gap',
      type: 'length',
    },
    {
      name: 'wrap',
      label: 'Wrap',
      type: 'select',
      options: ['nowrap', 'wrap'],
      defaultValue: 'nowrap',
    },
    {
      name: 'alignContent',
      label: 'Align Content',
      type: 'select',
      options: [
        'flex-start',
        'center',
        'flex-end',
        'space-between',
        'space-around',
        'space-evenly',
        'stretch',
      ],
      defaultValue: 'flex-start',
    },
    {
      name: 'responsive',
      label: 'Responsive layout',
      type: 'container-responsive',
    },
  ],
  defaults: {
    direction: 'column',
    contentWidth: 'boxed',
    width: '100%',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    wrap: 'nowrap',
    alignContent: 'flex-start',
  },
  allowsChildren: true,
};

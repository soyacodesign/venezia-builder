import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import ContainerRenderer from './ContainerRenderer.svelte';

describe('svelte/blocks/container/ContainerRenderer (SSR)', () => {
  it('renders nested children in document order', () => {
    const body = render(ContainerRenderer, {
      props: {
        id: 'container-1',
        content: {},
        children: [
          {
            id: 'child-heading',
            type: 'heading',
            content: { text: 'Nested heading', headingLevel: 2 },
          },
          {
            id: 'child-text',
            type: 'text',
            content: { text: 'Nested copy' },
          },
        ],
      },
    }).body;

    expect(body).toContain('id="container-1"');
    expect(body).toContain('sb-container-inner');
    expect(body).toContain('Nested heading');
    expect(body).toContain('Nested copy');
    expect(body).not.toContain('<script');
  });

  it('renders column by default and row when direction is row', () => {
    const defaultBody = render(ContainerRenderer, {
      props: { id: 'container-default', content: {}, children: [] },
    }).body;
    const rowBody = render(ContainerRenderer, {
      props: { id: 'container-row', content: { direction: 'row' }, children: [] },
    }).body;

    expect(defaultBody).toContain('sb-container--column');
    expect(rowBody).toContain('sb-container--row');
  });
});

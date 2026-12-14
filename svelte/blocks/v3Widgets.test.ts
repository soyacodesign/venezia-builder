// SSR tests for the v3 widget set
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import HeadingRenderer from './heading/HeadingRenderer.svelte';
import TextRenderer from './text/TextRenderer.svelte';
import ButtonRenderer from './button/ButtonRenderer.svelte';
import ImageRenderer from './image/ImageRenderer.svelte';
import DividerRenderer from './divider/DividerRenderer.svelte';
import SpacerRenderer from './spacer/SpacerRenderer.svelte';
import NavbarRenderer from './navbar/NavbarRenderer.svelte';
import ColumnsRenderer from './columns/ColumnsRenderer.svelte';

describe('v3 widgets (SSR)', () => {
  it('heading renders the requested level', () => {
    const body = render(HeadingRenderer, {
      props: { id: 'widget-1', content: { text: 'Hello', headingLevel: 3 } },
    }).body;
    expect(body).toMatch(/<h3[^>]*>Hello/);
    expect(body).toContain('sb-heading');
  });

  it('text renders a paragraph', () => {
    const body = render(TextRenderer, {
      props: { id: 'widget-1', content: { text: 'Some copy' } },
    }).body;
    expect(body).toMatch(/<p[^>]*>Some copy/);
    expect(body).toContain('sb-text');
  });

  it('button renders a link with variant', () => {
    const body = render(ButtonRenderer, {
      props: {
        id: 'widget-1',
        content: {
          label: 'Join',
          url: 'https://example.com/join',
          variant: 'secondary',
        },
      },
    }).body;
    expect(body).toContain('href="https://example.com/join"');
    expect(body).toContain('sb-button-link--secondary');
  });

  it('image renders width, height, alt and caption', () => {
    const body = render(ImageRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Gym',
          image: {
            src: 'https://example.com/gym.jpg',
            alt: 'Weight room',
            width: 1200,
            height: 800,
          },
          caption: 'Main floor',
        },
      },
    }).body;
    expect(body).toContain('src="https://example.com/gym.jpg"');
    expect(body).toContain('alt="Weight room"');
    expect(body).toContain('width="1200"');
    expect(body).toContain('height="800"');
    expect(body).toContain('Main floor');
  });

  it('divider renders a semantic hr', () => {
    const body = render(DividerRenderer, {
      props: { id: 'widget-1', content: { style: 'dashed' } },
    }).body;
    expect(body).toContain('<hr');
    expect(body).toContain('sb-divider-line--dashed');
  });

  it('spacer is decorative and sized', () => {
    const body = render(SpacerRenderer, {
      props: { id: 'widget-1', content: { size: 'lg' } },
    }).body;
    expect(body).toContain('sb-spacer--lg');
    expect(body).toContain('aria-hidden="true"');
  });

  it('navbar renders brand, links and CTA', () => {
    const body = render(NavbarRenderer, {
      props: {
        id: 'widget-1',
        content: {
          brand: 'Venezia',
          links: [{ id: 'n1', label: 'Home', url: 'https://example.com' }],
          ctaText: 'Join',
          ctaUrl: 'https://example.com/join',
          sticky: true,
        },
      },
    }).body;
    expect(body).toContain('<header');
    expect(body).toContain('sb-navbar--sticky');
    expect(body).toContain('type="checkbox"');
    expect(body).toContain('sb-navbar-toggle');
    expect(body).toContain('Venezia');
    expect(body).toContain('href="https://example.com"');
    expect(body).toContain('Join');
    expect(body).not.toContain('<script');
  });

  it('columns renders section heading and column cards', () => {
    const body = render(ColumnsRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Services',
          items: [
            {
              id: 'c1',
              title: 'Coaching',
              text: 'One',
              buttonText: 'Go',
              buttonUrl: 'https://example.com',
            },
            { id: 'c2', title: 'Classes', text: 'Two' },
          ],
        },
      },
    }).body;
    expect(body).toMatch(/<h2[^>]*>Services/);
    expect(body.match(/<article/g)?.length).toBe(2);
    expect(body).toContain('Coaching');
  });
});

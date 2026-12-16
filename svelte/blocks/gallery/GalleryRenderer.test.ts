// svelte/blocks/gallery/GalleryRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import GalleryRenderer from './GalleryRenderer.svelte';

describe('svelte/blocks/gallery/GalleryRenderer (SSR)', () => {
  const content = {
    title: 'Gym Tour',
    headingLevel: 2,
    subtitle: 'High resolution glimpses into our facility.',
    images: [
      {
        id: 'img-1',
        src: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48',
        alt: 'Weight room racks',
        width: 800,
        height: 600,
      },
    ],
  };

  it('renders semantic figure, img with width/height and loading="lazy" without JS', () => {
    const result = render(GalleryRenderer, {
      props: {
        id: 'test-gallery',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-gallery"');
    expect(body).toContain('class="sb-gallery sb-test-gallery"');
    expect(body).toMatch(/<h2[^>]*>Gym Tour(?:<!---->)?<\/h2>/);
    expect(body).toContain('<figure class="sb-gallery-figure">');
    expect(body).toContain('src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48"');
    expect(body).toContain('alt="Weight room racks"');
    expect(body).toContain('width="800"');
    expect(body).toContain('height="600"');
    expect(body).toContain('loading="lazy"');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });

  it('renders CSS-only lightbox triggers and overlay without JS', () => {
    const result = render(GalleryRenderer, {
      props: {
        id: 'test-gallery',
        content: { ...content, lightbox: true },
        styles: {},
        advanced: {},
      },
    });
    const body = result.body;

    expect(body).toContain('href="#sb-lightbox-test-gallery-0"');
    expect(body).toContain('class="sb-gallery-trigger"');
    expect(body).toContain('id="sb-lightbox-test-gallery-0"');
    expect(body).toContain('role="dialog"');
    expect(body).toContain('aria-label="Image 1: Weight room racks"');
    expect(body).toContain('class="sb-gallery-backdrop"');
    expect(body).toContain('href="#test-gallery"');
    expect(body).toContain('class="sb-gallery-close"');
    expect(body).toContain('aria-label="Close lightbox"');
    expect(body).toContain('<figcaption class="sb-gallery-lightbox-caption">Weight room racks');
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
  });
});

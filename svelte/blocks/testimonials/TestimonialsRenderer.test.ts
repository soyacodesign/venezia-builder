// svelte/blocks/testimonials/TestimonialsRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import TestimonialsRenderer from './TestimonialsRenderer.svelte';

describe('svelte/blocks/testimonials/TestimonialsRenderer (SSR)', () => {
  const content = {
    title: 'Client Stories',
    headingLevel: 2,
    subtitle: 'Proven outcomes from our training facility.',
    items: [
      {
        id: 't-1',
        quote: 'Lost 20 lbs and gained real strength within 6 months.',
        author: 'Sarah Jenkins',
        role: 'Morning Cohort',
      },
    ],
  };

  it('renders semantic figure, blockquote, figcaption and cite without JS or handlers', () => {
    const result = render(TestimonialsRenderer, {
      props: {
        id: 'test-testimonials',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-testimonials"');
    expect(body).toContain('class="sb-testimonials sb-test-testimonials"');
    expect(body).toMatch(/<h2[^>]*>Client Stories(?:<!---->)?<\/h2>/);
    expect(body).toContain('<figure class="sb-testimonials-card">');
    expect(body).toContain('<blockquote class="sb-testimonials-quote sb-type-body">');
    expect(body).toContain('Lost 20 lbs and gained real strength within 6 months.');
    expect(body).toContain(
      '<cite class="sb-testimonials-author sb-type-body">Sarah Jenkins</cite>',
    );
    expect(body).toContain('<span class="sb-testimonials-role sb-type-body">Morning Cohort</span>');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

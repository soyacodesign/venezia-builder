import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import FeaturesRenderer from './FeaturesRenderer.svelte';

describe('svelte/blocks/features/FeaturesRenderer (SSR)', () => {
  const content = {
    title: 'Core Features',
    subtitle: 'Everything you need to succeed.',
    items: [
      {
        id: '1',
        title: 'Strength Training',
        description: 'Free weights and platforms',
        icon: 'star',
      },
      { id: '2', title: 'Cardio Zone', description: 'Treadmills and rowers', icon: 'heart' },
    ],
  };

  it('renders semantic HTML with h2, article and h3 in SSR without JS', () => {
    const result = render(FeaturesRenderer, {
      props: {
        id: 'features-1',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="features-1"');
    expect(body).toContain('class="sb-features sb-features-1"');
    expect(body).toMatch(/<h2[^>]*>Core Features(?:<!---->)?<\/h2>/);
    expect(body).toContain('Everything you need to succeed.');
    expect(body).toContain('<article');
    expect(body).toMatch(/<h3[^>]*>Strength Training(?:<!---->)?<\/h3>/);
    expect(body).toMatch(/<h3[^>]*>Cardio Zone(?:<!---->)?<\/h3>/);
    expect(body).toContain('Free weights and platforms');

    // No h1 allowed in secondary blocks
    expect(body).not.toContain('<h1');

    // Invariant assertions
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

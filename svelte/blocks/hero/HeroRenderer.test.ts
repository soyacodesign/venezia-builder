// core environment node tests for SSR
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import HeroRenderer from './HeroRenderer.svelte';

describe('svelte/blocks/hero/HeroRenderer (SSR)', () => {
  const content = {
    title: 'Transform Your Gym Operations',
    subtitle: 'All-in-one management platform.',
    ctaText: 'Start Free Trial',
    ctaUrl: 'https://example.com/signup',
  };

  it('renders semantic HTML with h1 and anchor in SSR without JS or handlers', () => {
    const result = render(HeroRenderer, {
      props: {
        id: 'hero-block-1',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="hero-block-1"');
    expect(body).toContain('class="sb-hero sb-hero-block-1"');
    expect(body).toMatch(/<h1[^>]*>Transform Your Gym Operations(?:<!---->)?<\/h1>/);
    expect(body).toContain('sb-type-h1');
    expect(body).toContain('All-in-one management platform.');
    expect(body).toContain('href="https://example.com/signup"');
    expect(body).toContain('Start Free Trial');

    // Invariants checks on output
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });

  it('renders customClass when specified in advanced props', () => {
    const result = render(HeroRenderer, {
      props: {
        content: { title: 'Simple Title' },
        styles: {},
        advanced: { customClass: 'custom-hero-class' },
      },
    });

    expect(result.body).toContain('custom-hero-class');
  });
});

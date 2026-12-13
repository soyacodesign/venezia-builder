import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import FaqRenderer from './FaqRenderer.svelte';

describe('svelte/blocks/faq/FaqRenderer (SSR)', () => {
  const content = {
    title: 'Common Questions',
    subtitle: 'Everything about our memberships',
    items: [
      {
        id: 'q1',
        question: 'Do you offer month-to-month plans?',
        answer: 'Yes, all memberships can be cancelled with 30 days notice.',
      },
    ],
  };

  it('renders semantic details, summary and heading without JS', () => {
    const result = render(FaqRenderer, {
      props: {
        id: 'faq-block-1',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="faq-block-1"');
    expect(body).toContain('class="sb-faq sb-faq-block-1"');
    expect(body).toMatch(/<h2[^>]*>Common Questions(?:<!---->)?<\/h2>/);
    expect(body).toContain('Everything about our memberships');
    expect(body).toContain('<details class="sb-faq-item">');
    expect(body).toContain('<summary class="sb-faq-summary">');
    expect(body).toContain('Do you offer month-to-month plans?');
    expect(body).toContain('Yes, all memberships can be cancelled');

    expect(body).not.toContain('<h1');
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
  });
});

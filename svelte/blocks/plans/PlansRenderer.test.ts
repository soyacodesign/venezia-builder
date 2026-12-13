// svelte/blocks/plans/PlansRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import PlansRenderer from './PlansRenderer.svelte';

describe('svelte/blocks/plans/PlansRenderer (SSR)', () => {
  const content = {
    title: 'Membership Packages',
    headingLevel: 2,
    subtitle: 'Transparent pricing with no hidden fees.',
    items: [
      {
        id: 'plan-basic',
        name: 'Essential Pass',
        price: '$29',
        period: '/mo',
        features: ['Gym Floor Access', 'Locker Room'],
        ctaText: 'Sign Up',
        ctaUrl: 'https://example.com/checkout/essential',
        highlighted: false,
      },
      {
        id: 'plan-vip',
        name: 'Unlimited VIP',
        price: '$89',
        period: '/mo',
        features: ['All Classes Included', 'Personal Trainer Consult'],
        ctaText: 'Join VIP',
        ctaUrl: 'https://example.com/checkout/vip',
        highlighted: true,
      },
    ],
  };

  it('renders semantic ul, li, h2, h3 and secure cta links without JS', () => {
    const result = render(PlansRenderer, {
      props: {
        id: 'test-plans',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-plans"');
    expect(body).toContain('class="sb-plans sb-test-plans"');
    expect(body).toMatch(/<h2[^>]*>Membership Packages(?:<!---->)?<\/h2>/);
    expect(body).toContain('<ul class="sb-plans-grid">');
    expect(body).toContain('<li class="sb-plans-card">');
    expect(body).toContain('sb-plans-card-highlighted');
    expect(body).toContain('Essential Pass');
    expect(body).toContain('Unlimited VIP');
    expect(body).toContain('$89');
    expect(body).toContain('href="https://example.com/checkout/vip"');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

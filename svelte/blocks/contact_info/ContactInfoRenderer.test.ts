// svelte/blocks/contact_info/ContactInfoRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import ContactInfoRenderer from './ContactInfoRenderer.svelte';

describe('svelte/blocks/contact_info/ContactInfoRenderer (SSR)', () => {
  const content = {
    title: 'Visit Our Club',
    headingLevel: 2,
    subtitle: 'Conveniently located in downtown.',
    name: 'Metropolis Fitness',
    address: '456 Main St, Metropolis, NY',
    phone: '+1 (555) 019-2834',
    email: 'contact@metropolisfit.com',
    hours: [
      {
        id: 'h-1',
        days: ['Monday', 'Tuesday', 'Wednesday'],
        opens: '06:00',
        closes: '22:00',
      },
    ],
  };

  it('renders semantic address, tel, mailto and hours without JS', () => {
    const result = render(ContactInfoRenderer, {
      props: {
        id: 'test-contact',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-contact"');
    expect(body).toContain('class="sb-contact_info sb-test-contact"');
    expect(body).toMatch(/<h2[^>]*>Visit Our Club(?:<!---->)?<\/h2>/);
    expect(body).toContain('Metropolis Fitness');
    expect(body).toContain(
      '<address class="sb-contact_info-address">456 Main St, Metropolis, NY</address>',
    );
    expect(body).toContain('href="tel:+15550192834"');
    expect(body).toContain('href="mailto:contact@metropolisfit.com"');
    expect(body).toContain('06:00 - 22:00');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

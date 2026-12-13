// svelte/blocks/lead_form/LeadFormRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import LeadFormRenderer from './LeadFormRenderer.svelte';

describe('svelte/blocks/lead_form/LeadFormRenderer (SSR)', () => {
  const content = {
    title: 'Start Training',
    headingLevel: 2,
    subtitle: 'Fill out this form to claim your trial.',
    action: 'https://example.com/api/contact',
    submitLabel: 'Claim Pass',
    subject: 'Trial Pass Request',
    redirectUrl: 'https://example.com/thank-you',
    fields: [
      {
        id: 'f-name',
        name: 'fullName',
        label: 'Full Name',
        type: 'text',
        required: true,
      },
      {
        id: 'f-email',
        name: 'email',
        label: 'Email Address',
        type: 'email',
        required: true,
      },
      {
        id: 'f-msg',
        name: 'notes',
        label: 'Additional Notes',
        type: 'textarea',
        required: false,
      },
    ],
  };

  it('renders semantic form, method POST, https action, label for and inputs without JS', () => {
    const result = render(LeadFormRenderer, {
      props: {
        id: 'test-form',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-form"');
    expect(body).toContain('class="sb-lead_form sb-test-form"');
    expect(body).toMatch(/<h2[^>]*>Start Training(?:<!---->)?<\/h2>/);
    expect(body).toContain('<form method="POST" action="https://example.com/api/contact"');
    expect(body).toContain('name="_subject" value="Trial Pass Request"');
    expect(body).toContain('name="_next" value="https://example.com/thank-you"');
    expect(body).toContain('for="field-test-form-fullName"');
    expect(body).toContain('name="fullName"');
    expect(body).toContain('type="email"');
    expect(body).toContain('<textarea');
    expect(body).toContain('Claim Pass');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

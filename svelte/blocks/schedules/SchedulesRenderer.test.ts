// svelte/blocks/schedules/SchedulesRenderer.test.ts
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import SchedulesRenderer from './SchedulesRenderer.svelte';

describe('svelte/blocks/schedules/SchedulesRenderer (SSR)', () => {
  const content = {
    title: 'Training Schedule',
    headingLevel: 2,
    subtitle: 'Daily routine for all fitness levels.',
    items: [
      {
        id: 's-1',
        label: 'Early Bird Cardio',
        time: '06:00 AM',
        instructor: 'Emma Stone',
      },
      {
        id: 's-2',
        label: 'Evening Powerlifting',
        time: '07:00 PM',
        instructor: 'Marcus Vance',
      },
    ],
  };

  it('renders semantic table, caption, thead, tbody and th[scope] without JS', () => {
    const result = render(SchedulesRenderer, {
      props: {
        id: 'test-schedules',
        content,
        styles: {},
        advanced: {},
      },
    });

    const body = result.body;

    expect(body).toContain('<section');
    expect(body).toContain('id="test-schedules"');
    expect(body).toContain('class="sb-schedules sb-test-schedules"');
    expect(body).toMatch(/<h2[^>]*>Training Schedule(?:<!---->)?<\/h2>/);
    expect(body).toContain('<table class="sb-schedules-table sb-type-body">');
    expect(body).toContain(
      '<caption class="sb-schedules-caption">Class Schedule &amp; Timings</caption>',
    );
    expect(body).toContain('<th scope="col" class="sb-schedules-th">Class</th>');
    expect(body).toContain('Early Bird Cardio');
    expect(body).toContain('06:00 AM');
    expect(body).toContain('Emma Stone');
    expect(body).toContain('Marcus Vance');

    // Invariantes
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
    expect(body).not.toContain('<script');
    expect(body).not.toContain('{@html');
  });
});

// core/seo/extractSeo.test.ts
import { describe, it, expect } from 'vitest';
import { extractSeo } from './extractSeo';
import type { GlobalSettings } from '../types/global';
import type { Block } from '../types/block';

describe('core/seo/extractSeo', () => {
  const dummySettings: GlobalSettings = {
    colors: [],
    fonts: [],
    typographyPresets: {
      heading: {
        font: { source: 'custom', value: 'sans-serif' },
        size: { desktop: '2rem' },
        weight: 700,
        lineHeight: '1.2',
        letterSpacing: '0',
      },
      body: {
        font: { source: 'custom', value: 'sans-serif' },
        size: { desktop: '1rem' },
        weight: 400,
        lineHeight: '1.5',
        letterSpacing: '0',
      },
      accent: {
        font: { source: 'custom', value: 'sans-serif' },
        size: { desktop: '1rem' },
        weight: 600,
        lineHeight: '1.4',
        letterSpacing: '0',
      },
    },
    layout: { containerWidth: 1200, sectionGap: '2rem', breakpoints: { tablet: 768, mobile: 480 } },
    borderRadius: '4px',
  };

  it('extractSeo con blocks vacíos devuelve SeoResult con estructura válida', () => {
    const res = extractSeo([], dummySettings);
    expect(res).toBeDefined();
    expect(res.title).toBe('');
    expect(res.description).toBe('');
    expect(res.og).toEqual({ title: '', description: '' });
    expect(Array.isArray(res.jsonLd)).toBe(true);
    expect(res.jsonLd).toHaveLength(0);
  });

  it('extractSeo extrae título y descripción de hero, FAQPage de faq y ExerciseGym de contact_info', () => {
    const blocks: Block[] = [
      {
        id: 'hero-1',
        type: 'hero',
        content: {
          title: 'Ultimate Gym Experience',
          subtitle: 'Join the finest athletic club in downtown.',
        },
      },
      {
        id: 'faq-1',
        type: 'faq',
        content: {
          items: [
            {
              id: 'q1',
              question: 'Do you offer showers?',
              answer: {
                type: 'paragraph',
                children: [{ text: 'Yes, full locker rooms with showers.' }],
              },
            },
          ],
        },
      },
      {
        id: 'contact-1',
        type: 'contact_info',
        content: {
          name: 'Metro Fitness',
          address: '456 Iron Street',
          phone: '+1 555 123 4567',
          hours: [
            {
              days: ['Monday', 'Tuesday', 'Wednesday'],
              opens: '06:00',
              closes: '22:00',
            },
          ],
        },
      },
    ];

    const res = extractSeo(blocks, dummySettings);
    expect(res.title).toBe('Ultimate Gym Experience');
    expect(res.description).toBe('Join the finest athletic club in downtown.');
    expect(res.og.title).toBe('Ultimate Gym Experience');
    expect(res.og.description).toBe('Join the finest athletic club in downtown.');
    expect(res.jsonLd).toHaveLength(2);

    const faqNode = res.jsonLd.find((n) => n['@type'] === 'FAQPage');
    expect(faqNode).toBeDefined();
    if (faqNode && faqNode['@type'] === 'FAQPage') {
      expect(faqNode['@context']).toBe('https://schema.org');
      expect(faqNode.mainEntity).toHaveLength(1);
      expect(faqNode.mainEntity[0]!.name).toBe('Do you offer showers?');
      expect(faqNode.mainEntity[0]!.acceptedAnswer.text).toBe(
        'Yes, full locker rooms with showers.',
      );
    }

    const gymNode = res.jsonLd.find((n) => n['@type'] === 'ExerciseGym');
    expect(gymNode).toBeDefined();
    if (gymNode && gymNode['@type'] === 'ExerciseGym') {
      expect(gymNode['@context']).toBe('https://schema.org');
      expect(gymNode.name).toBe('Metro Fitness');
      expect(gymNode.address).toBe('456 Iron Street');
      expect(gymNode.telephone).toBe('+1 555 123 4567');
      expect(gymNode.openingHoursSpecification).toEqual([
        {
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday'],
          opens: '06:00',
          closes: '22:00',
        },
      ]);
    }
  });

  it('handles strings containing </script> safely within plain text extraction', () => {
    const blocks: Block[] = [
      {
        id: 'faq-injection',
        type: 'faq',
        content: {
          items: [
            {
              id: 'q-inject',
              question: 'How to use </script><script>alert(1)</script>?',
              answer: {
                type: 'paragraph',
                children: [{ text: 'Never inject </script> unescaped.' }],
              },
            },
          ],
        },
      },
    ];

    const res = extractSeo(blocks, dummySettings);
    expect(res.jsonLd).toHaveLength(1);
    const faq = res.jsonLd[0]!;
    if (faq['@type'] === 'FAQPage') {
      expect(faq.mainEntity[0]!.name).toBe('How to use </script><script>alert(1)</script>?');
      expect(faq.mainEntity[0]!.acceptedAnswer.text).toBe('Never inject </script> unescaped.');
    }
  });
});

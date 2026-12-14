// core/seo/extractSeo.ts
import type { Block } from '../types/block.js';
import type { GlobalSettings } from '../types/global.js';
import type {
  SeoResult,
  JsonLdNode,
  FaqQuestionJsonLd,
  LocalBusinessJsonLd,
  OpeningHoursSpecification,
} from '../types/seo.js';
import type { RichTextDocument } from '../types/richtext.js';
import { flattenBlocks } from '../page/flattenBlocks.js';

function extractPlainText(doc: unknown): string {
  if (!doc) return '';
  if (typeof doc === 'string') return doc;
  if (Array.isArray(doc)) {
    return (doc as RichTextDocument)
      .map((node) => {
        if (node.type === 'paragraph' || node.type === 'heading') {
          return (node.children || [])
            .map((c) => ('text' in c ? c.text : (c.children || []).map((sc) => sc.text).join('')))
            .join(' ');
        }
        if (node.type === 'list') {
          return (node.items || [])
            .map((item) =>
              (item.children || [])
                .map((c) =>
                  'text' in c ? c.text : (c.children || []).map((sc) => sc.text).join(''),
                )
                .join(' '),
            )
            .join(' ');
        }
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }
  if (typeof doc === 'object' && doc !== null && 'children' in doc) {
    const children = (doc as { children: Array<{ text?: string }> }).children;
    if (Array.isArray(children)) {
      return children.map((c) => c.text || '').join('');
    }
  }
  return '';
}

export function extractSeo(blocks: Block[], _settings: GlobalSettings): SeoResult {
  let pageTitle = '';
  let pageDescription = '';
  const allBlocks = flattenBlocks(blocks);

  const heroBlock = allBlocks.find((b) => b.type === 'hero');
  if (heroBlock && heroBlock.content) {
    if (typeof heroBlock.content.title === 'string' && heroBlock.content.title.trim()) {
      pageTitle = heroBlock.content.title.trim();
    }
    if (typeof heroBlock.content.subtitle === 'string' && heroBlock.content.subtitle.trim()) {
      pageDescription = heroBlock.content.subtitle.trim();
    }
  }

  const jsonLd: JsonLdNode[] = [];

  // 1. Extraer FAQ -> FAQPage (Question + acceptedAnswer)
  const faqQuestions: FaqQuestionJsonLd[] = [];
  for (const block of allBlocks) {
    if (block.type === 'faq' && block.content && Array.isArray(block.content.items)) {
      for (const item of block.content.items) {
        if (
          item &&
          typeof item === 'object' &&
          typeof item.question === 'string' &&
          item.question.trim()
        ) {
          const plainAnswer = extractPlainText(item.answer);
          if (plainAnswer.trim()) {
            faqQuestions.push({
              '@type': 'Question',
              name: item.question.trim(),
              acceptedAnswer: {
                '@type': 'Answer',
                text: plainAnswer.trim(),
              },
            });
          }
        }
      }
    }
  }

  if (faqQuestions.length > 0) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqQuestions,
    });
  }

  // 2. Extraer contact_info -> LocalBusiness (ExerciseGym) + OpeningHoursSpecification
  for (const block of allBlocks) {
    if (block.type === 'contact_info' && block.content) {
      const c = block.content;
      const businessName = typeof c.name === 'string' && c.name.trim() ? c.name.trim() : '';
      if (businessName) {
        const openingHours: OpeningHoursSpecification[] = [];
        if (Array.isArray(c.hours)) {
          for (const h of c.hours) {
            if (h && typeof h === 'object' && h.opens && h.closes) {
              const days = Array.isArray(h.days)
                ? h.days
                : typeof h.days === 'string'
                  ? h.days
                      .split(',')
                      .map((d: string) => d.trim())
                      .filter(Boolean)
                  : [];
              openingHours.push({
                dayOfWeek: days,
                opens: String(h.opens).trim(),
                closes: String(h.closes).trim(),
              });
            }
          }
        }

        const localBusiness: LocalBusinessJsonLd = {
          '@context': 'https://schema.org',
          '@type': 'ExerciseGym',
          name: businessName,
        };

        if (typeof c.address === 'string' && c.address.trim()) {
          localBusiness.address = c.address.trim();
        }
        if (typeof c.phone === 'string' && c.phone.trim()) {
          localBusiness.telephone = c.phone.trim();
        }
        if (openingHours.length > 0) {
          localBusiness.openingHoursSpecification = openingHours;
        }

        jsonLd.push(localBusiness);
      }
    }
  }

  return {
    title: pageTitle,
    description: pageDescription,
    og: {
      title: pageTitle,
      description: pageDescription,
    },
    jsonLd,
  };
}

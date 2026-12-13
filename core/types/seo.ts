// core/types/seo.ts
// ENTRADA != SALIDA
export interface FaqItemInput {
  question: string;
  answer: string;
}

export interface LocalBusinessInput {
  name: string;
  address?: string;
  phone?: string;
  hours?: Array<{ days: string[]; opens: string; closes: string }>;
}

export interface FaqQuestionJsonLd {
  '@type': 'Question';
  name: string;
  acceptedAnswer: { '@type': 'Answer'; text: string };
}

export interface OpeningHoursSpecification {
  dayOfWeek: string[];
  opens: string;
  closes: string;
}

export interface LocalBusinessJsonLd {
  '@context'?: 'https://schema.org';
  '@type': 'ExerciseGym' | 'HealthClub';
  name: string;
  address?: string;
  telephone?: string;
  openingHoursSpecification?: OpeningHoursSpecification[];
}

export type JsonLdNode =
  | {
      '@context'?: 'https://schema.org';
      '@type': 'FAQPage';
      mainEntity: FaqQuestionJsonLd[];
    }
  | LocalBusinessJsonLd;

export interface SeoResult {
  title: string;
  description: string;
  og: { title: string; description: string; image?: string };
  jsonLd: JsonLdNode[];
  canonical?: string;
  language?: string;
}

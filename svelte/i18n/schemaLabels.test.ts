// svelte/i18n/schemaLabels.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { blockRegistry } from '../../core/blocks/registry';
import {
  blockLabelTranslations,
  categoryTranslations,
  propertyLabelTranslations,
  registerSchemaLabels,
  translateBlockLabel,
  translateCategory,
  translatePropertyLabel,
} from './schemaLabels';
import { setLocale } from './index';

type TranslationMap = Record<string, Record<string, string>>;

function assertLocaleParity(map: TranslationMap): void {
  for (const [key, entry] of Object.entries(map)) {
    expect(entry.en, `missing en for ${key}`).toBeTruthy();
    expect(entry.es, `missing es for ${key}`).toBeTruthy();
  }
}

describe('schema label translations', () => {
  beforeEach(() => {
    setLocale('en');
  });

  it('covers every block label, category and property label', () => {
    const missing = new Set<string>();

    for (const schema of Object.values(blockRegistry)) {
      if (!schema) continue;
      if (!blockLabelTranslations[schema.label]) missing.add(`block:${schema.label}`);
      if (!categoryTranslations[schema.category]) missing.add(`category:${schema.category}`);

      for (const property of schema.properties) {
        if (!propertyLabelTranslations[property.label]) {
          missing.add(`property:${property.label}`);
        }
        for (const field of property.itemFields ?? []) {
          if (!propertyLabelTranslations[field.label]) {
            missing.add(`property:${field.label}`);
          }
        }
      }
    }

    expect([...missing].sort()).toEqual([]);
  });

  it('has en and es for every entry', () => {
    assertLocaleParity(blockLabelTranslations);
    assertLocaleParity(categoryTranslations);
    assertLocaleParity(propertyLabelTranslations);
  });

  it('translates metadata to Spanish when the locale changes', () => {
    setLocale('es');

    expect(translateBlockLabel('Features')).toBe('Características');
    expect(translateBlockLabel('Gallery')).toBe('Galería');
    expect(translateCategory('content')).toBe('contenido');
    expect(translatePropertyLabel('Section Title')).toBe('Título de Sección');
  });

  it('falls back to the source label when it is unknown', () => {
    setLocale('es');

    expect(translateBlockLabel('Unknown block')).toBe('Unknown block');
    expect(translateCategory('unknown')).toBe('unknown');
    expect(translatePropertyLabel('Unknown property')).toBe('Unknown property');
  });

  it('registers external schema labels with precedence and dispose cleanup', () => {
    const dispose = registerSchemaLabels({
      blocks: {
        'Promo Banner': { en: 'Promo Banner', es: 'Banner promo' },
        Features: { es: 'Ventajas' },
      },
      categories: { content: { es: 'bloques' } },
      properties: { 'Promo Title': { en: 'Promo Title', es: 'Título promo' } },
    });
    setLocale('es');

    expect(translateBlockLabel('Promo Banner')).toBe('Banner promo');
    expect(translateBlockLabel('Features')).toBe('Ventajas');
    expect(translateCategory('content')).toBe('bloques');
    expect(translatePropertyLabel('Promo Title')).toBe('Título promo');

    dispose();
    expect(translateBlockLabel('Promo Banner')).toBe('Promo Banner');
    expect(translateBlockLabel('Features')).toBe('Características');
    expect(translateCategory('content')).toBe('contenido');
    expect(translatePropertyLabel('Promo Title')).toBe('Promo Title');
  });
});

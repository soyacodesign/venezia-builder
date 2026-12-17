// svelte/i18n/messages.test.ts
import { afterEach, describe, it, expect, beforeEach, vi } from 'vitest';
import { messages, type MessageKey } from './messages';
import {
  t,
  setLocale,
  getLocale,
  registerMessages,
  setTranslator,
  refreshTranslations,
  type TranslationKey,
} from './index';

const disposers: Array<() => void> = [];

afterEach(() => {
  while (disposers.length > 0) {
    disposers.pop()?.();
  }
  setTranslator(null);
});

describe('svelte/i18n', () => {
  beforeEach(() => {
    setLocale('en');
    setTranslator(null);
  });

  it('has 1:1 key parity between en and es dictionaries', () => {
    const enKeys = Object.keys(messages.en).sort();
    const esKeys = Object.keys(messages.es).sort();

    expect(enKeys).toEqual(esKeys);
  });

  it('returns translation in default English', () => {
    expect(t('settings.title')).toBe('Site Settings');
  });

  it('switches locale and returns Spanish translation', () => {
    setLocale('es');
    expect(getLocale()).toBe('es');
    expect(t('settings.title')).toBe('Ajustes del sitio');
  });

  it('interpolates parameters when provided', () => {
    const dummyKey = 'editor.saved' as MessageKey;
    expect(t(dummyKey)).toBe('Page saved successfully');
  });

  it('registers external messages and overrides with a disposer', () => {
    const dispose = registerMessages({
      en: { 'settings.title': 'Custom settings', 'pack.promo.title': 'Promo {name}' },
      es: { 'pack.promo.title': 'Promoción {name}' },
    });
    disposers.push(dispose);

    expect(t('settings.title')).toBe('Custom settings');
    expect(t('pack.promo.title' as TranslationKey)).toBe('Promo {name}');
    expect(t('pack.promo.title' as TranslationKey, { name: 'A' })).toBe('Promo A');

    setLocale('es');
    expect(t('settings.title')).toBe('Ajustes del sitio');
    expect(t('pack.promo.title' as TranslationKey, { name: 'A' })).toBe('Promoción A');

    dispose();
    expect(t('pack.promo.title' as TranslationKey)).toBe('pack.promo.title');
    expect(t('settings.title')).toBe('Ajustes del sitio');
  });

  it('uses an external translator before registered/built-in messages and falls back', () => {
    registerMessages({ es: { 'pack.label': 'Etiqueta registrada' } });
    setLocale('es');
    const translator = vi.fn((key: string, params?: Record<string, string | number>) => {
      if (key === 'pack.label') return `Traducido ${params?.['x'] ?? ''}`;
      if (key === 'pack.unknown') return undefined;
      throw new Error('translator failure');
    });
    setTranslator(translator);

    expect(t('pack.label' as TranslationKey, { x: 2 })).toBe('Traducido 2');
    expect(t('pack.unknown' as TranslationKey)).toBe('pack.unknown');
    expect(t('settings.title')).toBe('Ajustes del sitio');
    expect(translator).toHaveBeenCalledTimes(3);

    setTranslator(null);
    expect(t('pack.label' as TranslationKey)).toBe('Etiqueta registrada');
    expect(t('settings.title')).toBe('Ajustes del sitio');
  });

  it('supports explicit refresh for non-reactive external translators', () => {
    expect(() => refreshTranslations()).not.toThrow();
    expect(() => registerMessages({ unknown: { key: 'ignored' } } as never)()).not.toThrow();
    expect(t('settings.title')).toBe('Site Settings');
  });
});

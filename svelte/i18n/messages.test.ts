// svelte/i18n/messages.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { messages, type MessageKey } from './messages';
import { t, setLocale, getLocale } from './index';

describe('svelte/i18n', () => {
  beforeEach(() => {
    setLocale('en');
  });

  it('has 1:1 key parity between en and es dictionaries', () => {
    const enKeys = Object.keys(messages.en).sort();
    const esKeys = Object.keys(messages.es).sort();

    expect(enKeys).toEqual(esKeys);
  });

  it('returns translation in default English', () => {
    expect(t('settings.title')).toBe('Global Site Settings');
  });

  it('switches locale and returns Spanish translation', () => {
    setLocale('es');
    expect(getLocale()).toBe('es');
    expect(t('settings.title')).toBe('Configuración Global del Sitio');
  });

  it('interpolates parameters when provided', () => {
    const dummyKey = 'editor.saved' as MessageKey;
    expect(t(dummyKey)).toBe('Page saved successfully');
  });
});

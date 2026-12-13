// svelte/i18n/index.ts
import { messages, type Locale, type MessageKey } from './messages';
import { localeState } from './locale.svelte';

export function setLocale(locale: Locale): void {
  localeState.current = locale;
}

export function getLocale(): Locale {
  return localeState.current;
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const locale = localeState.current;
  const dict = messages[locale] || messages.en;
  let str = dict[key] || messages.en[key] || key;

  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      str = str.replace(new RegExp(`{${paramKey}}`, 'g'), String(value));
    }
  }

  return str;
}

export type { MessageKey, Locale };

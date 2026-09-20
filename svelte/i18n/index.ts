// svelte/i18n/index.ts
import { messages, type Locale, type MessageKey } from './messages';

let currentLocale: Locale = 'en';

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const dict = messages[currentLocale] || messages.en;
  let str = dict[key] || messages.en[key] || key;

  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      str = str.replace(new RegExp(`{${paramKey}}`, 'g'), String(value));
    }
  }

  return str;
}

export type { MessageKey, Locale };

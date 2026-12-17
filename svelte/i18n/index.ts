// svelte/i18n/index.ts
import { messages, type Locale, type MessageKey } from './messages';
import { localeState } from './locale.svelte';

export type TranslationKey = MessageKey | (string & {});
export type TranslationParams = Record<string, string | number>;

/** External translator adapter. Return `undefined` to fall back to built-in messages. */
export type ExternalTranslator = (key: string, params?: TranslationParams) => string | undefined;

export type ExternalMessages = Partial<Record<Locale, Record<string, string>>>;

const externalMessages: Record<Locale, Record<string, string>> = { en: {}, es: {} };
let externalTranslator: ExternalTranslator | null = null;

function bumpRevision(): void {
  localeState.revision += 1;
}

function isLocale(value: string): value is Locale {
  return value === 'en' || value === 'es';
}

/**
 * Registers external messages/overrides for the built-in locales (`en`, `es`).
 * Custom keys are allowed (for packs or product copy); overrides take precedence
 * over built-in strings but not over an external translator. Returns a disposer
 * that restores the previous entries.
 */
export function registerMessages(overrides: ExternalMessages): () => void {
  const applied: Array<{
    locale: Locale;
    key: string;
    hadPrevious: boolean;
    previous: string | undefined;
    value: string;
  }> = [];

  for (const [rawLocale, dictionary] of Object.entries(overrides)) {
    if (!isLocale(rawLocale) || !dictionary) continue;
    for (const [key, value] of Object.entries(dictionary)) {
      if (typeof value !== 'string') continue;
      const target = externalMessages[rawLocale];
      const hadPrevious = Object.prototype.hasOwnProperty.call(target, key);
      const previous = target[key];
      target[key] = value;
      applied.push({ locale: rawLocale, key, hadPrevious, previous, value });
    }
  }
  bumpRevision();

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    for (let index = applied.length - 1; index >= 0; index -= 1) {
      const entry = applied[index]!;
      const target = externalMessages[entry.locale];
      if (target[entry.key] !== entry.value) continue;
      if (entry.hadPrevious && entry.previous !== undefined) {
        target[entry.key] = entry.previous;
      } else {
        delete target[entry.key];
      }
    }
    bumpRevision();
  };
}

/**
 * Sets an external translator (for example an adapter over the host app's
 * i18n library). The translator receives the key and params; returning
 * `undefined` (or throwing) falls back to registered/built-in messages.
 * Pass `null` to remove it.
 */
export function setTranslator(translator: ExternalTranslator | null): void {
  externalTranslator = translator;
  bumpRevision();
}

/**
 * Bumps the reactive translation revision. Call this after the host app's own
 * locale changes when using `setTranslator` with a non-reactive translator.
 */
export function refreshTranslations(): void {
  bumpRevision();
}

export function setLocale(locale: Locale): void {
  localeState.current = locale;
  bumpRevision();
}

export function getLocale(): Locale {
  return localeState.current;
}

export function t(key: TranslationKey, params?: TranslationParams): string {
  const locale = localeState.current;
  // Read the revision so Svelte re-renders when messages/translator change.
  void localeState.revision;

  let value: string | undefined;
  if (externalTranslator) {
    try {
      value = externalTranslator(key, params);
    } catch {
      value = undefined;
    }
  }
  if (value === undefined) {
    value = externalMessages[locale][key] ?? messages[locale][key as MessageKey];
  }
  if (value === undefined && locale !== 'en') {
    value = messages.en[key as MessageKey];
  }
  let str = value ?? key;

  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
    }
  }

  return str;
}

export type { MessageKey, Locale };

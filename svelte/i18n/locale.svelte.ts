import type { Locale } from './messages';

class LocaleState {
  current = $state<Locale>('en');
}

export const localeState = new LocaleState();

import type { Locale } from './messages';

class LocaleState {
  current = $state<Locale>('en');
  revision = $state(0);
}

export const localeState = new LocaleState();

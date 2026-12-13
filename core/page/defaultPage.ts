// core/page/defaultPage.ts
import type { GlobalSettings } from '../types/global.js';
import { CURRENT_SCHEMA_VERSION, type SavedPage } from '../types/page.js';

export function createDefaultPage(settings: GlobalSettings): SavedPage {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    globalSettings: settings,
    blocks: [],
    seo: {
      title: '',
      description: '',
      og: {
        title: '',
        description: '',
      },
      jsonLd: [],
    },
  };
}

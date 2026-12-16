import type { SavedPage, ValidatedPage } from '../../core/types/page';
import { validatePage } from '../../core/validators/validatePage';

export const MAX_PAGE_JSON_BYTES = 512 * 1024;

export class PageJsonTooLargeError extends Error {
  constructor() {
    super(`Page JSON exceeds the maximum allowed size of ${MAX_PAGE_JSON_BYTES} bytes`);
    this.name = 'PageJsonTooLargeError';
  }
}

export function exportPageJson(page: SavedPage): string {
  const validated = validatePage(page);
  return `${JSON.stringify(validated, null, 2)}\n`;
}

export function importPageJson(text: string): ValidatedPage {
  if (new TextEncoder().encode(text).byteLength > MAX_PAGE_JSON_BYTES) {
    throw new PageJsonTooLargeError();
  }
  const parsed: unknown = JSON.parse(text);
  return validatePage(parsed);
}

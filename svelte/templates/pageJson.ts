import type { SavedPage, ValidatedPage } from '../../core/types/page';
import { validatePage } from '../../core/validators/validatePage';

export function exportPageJson(page: SavedPage): string {
  const validated = validatePage(page);
  return `${JSON.stringify(validated, null, 2)}\n`;
}

export function importPageJson(text: string): ValidatedPage {
  const parsed: unknown = JSON.parse(text);
  return validatePage(parsed);
}

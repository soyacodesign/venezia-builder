import type { SavedPage } from '../../core/types/page';
import type { BlockTemplate } from './registry';

const DEFAULT_KEY = 'venezia_custom_templates';

interface StoredCustomTemplate {
  id: string;
  name: string;
  page: SavedPage;
}

function readRecords(key: string): StoredCustomTemplate[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is StoredCustomTemplate => {
      if (typeof entry !== 'object' || entry === null) return false;
      const record = entry as Record<string, unknown>;
      return (
        typeof record['id'] === 'string' &&
        typeof record['name'] === 'string' &&
        typeof record['page'] === 'object' &&
        record['page'] !== null
      );
    });
  } catch {
    return [];
  }
}

function writeRecords(key: string, records: StoredCustomTemplate[]): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(key, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

function toTemplate(record: StoredCustomTemplate): BlockTemplate {
  return {
    id: record.id,
    name: record.name,
    category: 'custom',
    page: record.page,
  };
}

export function loadCustomTemplates(key = DEFAULT_KEY): BlockTemplate[] {
  return readRecords(key).map(toTemplate);
}

export function saveCustomTemplate(
  name: string,
  page: SavedPage,
  key = DEFAULT_KEY,
): BlockTemplate | null {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `custom_${crypto.randomUUID()}`
      : `custom_${Date.now()}`;
  const record: StoredCustomTemplate = {
    id,
    name: trimmed.slice(0, 80),
    page,
  };
  const records = readRecords(key);
  if (!writeRecords(key, [record, ...records])) return null;
  return toTemplate(record);
}

export function deleteCustomTemplate(id: string, key = DEFAULT_KEY): boolean {
  const records = readRecords(key);
  const next = records.filter((record) => record.id !== id);
  if (next.length === records.length) return false;
  return writeRecords(key, next);
}

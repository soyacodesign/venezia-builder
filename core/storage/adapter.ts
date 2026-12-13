// core/storage/adapter.ts
import type { SavedPage, ValidatedPage } from '../types/page.js';

export interface StorageAdapter {
  load(): Promise<SavedPage | null>; // null = aún no existe página guardada
  save(validated: ValidatedPage): Promise<void>; // solo validado (I3 tipado)
}

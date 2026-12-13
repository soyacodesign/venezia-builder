// adapters/supabaseAdapter.ts
import type { StorageAdapter } from '../core/storage/adapter.js';
import type { SavedPage, ValidatedPage } from '../core/types/page.js';

export class SupabaseAdapterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SupabaseAdapterError';
  }
}

/**
 * Cliente estructural SupabaseLike para Dependency Injection pura.
 * No depende ni importa @supabase/supabase-js.
 * Utiliza estrictamente la sesión del cliente autenticado con RLS.
 */
export interface SupabaseQueryFilter {
  eq(
    column: string,
    value: string | number,
  ): {
    maybeSingle(): Promise<{ data: unknown; error: unknown }>;
  };
}

export interface SupabaseTableQuery {
  select(columns: string): SupabaseQueryFilter;
  upsert(
    payload: Record<string, unknown>,
    options?: { onConflict?: string },
  ): Promise<{ error: unknown }>;
}

export interface SupabaseLike {
  from(table: string): SupabaseTableQuery;
}

export interface SupabaseAdapterOptions {
  client: SupabaseLike;
  table?: string;
  pageId?: string;
  pageIdColumn?: string;
  dataColumn?: string;
}

export class SupabaseAdapter implements StorageAdapter {
  private readonly client: SupabaseLike;
  private readonly table: string;
  private readonly pageId: string;
  private readonly pageIdColumn: string;
  private readonly dataColumn: string;

  constructor(options: SupabaseAdapterOptions) {
    if (!options || !options.client) {
      throw new SupabaseAdapterError(
        'A Supabase client instance is required (authenticated user session via RLS)',
      );
    }
    this.client = options.client;
    this.table = options.table ?? 'gym_landing_pages';
    this.pageId = options.pageId ?? 'default';
    this.pageIdColumn = options.pageIdColumn ?? 'id';
    this.dataColumn = options.dataColumn ?? 'data';
  }

  async load(): Promise<SavedPage | null> {
    const { data, error } = await this.client
      .from(this.table)
      .select(this.dataColumn)
      .eq(this.pageIdColumn, this.pageId)
      .maybeSingle();

    if (error) {
      throw new SupabaseAdapterError(
        `Failed to load page from Supabase: ${typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : String(error)}`,
      );
    }

    if (!data) {
      return null;
    }

    const rawPayload =
      typeof data === 'object' && this.dataColumn in data
        ? (data as Record<string, unknown>)[this.dataColumn]
        : data;

    if (rawPayload === null || rawPayload === undefined) {
      return null;
    }

    if (typeof rawPayload === 'string') {
      try {
        return JSON.parse(rawPayload) as SavedPage;
      } catch {
        throw new SupabaseAdapterError('Stored page payload in Supabase is corrupted JSON string');
      }
    }

    if (typeof rawPayload === 'object') {
      return rawPayload as SavedPage;
    }

    throw new SupabaseAdapterError('Invalid data format received from Supabase');
  }

  async save(validated: ValidatedPage): Promise<void> {
    const payload: Record<string, unknown> = {
      [this.pageIdColumn]: this.pageId,
      [this.dataColumn]: validated,
      updated_at: new Date().toISOString(),
    };

    const { error } = await this.client
      .from(this.table)
      .upsert(payload, { onConflict: this.pageIdColumn });

    if (error) {
      throw new SupabaseAdapterError(
        `Failed to save page to Supabase: ${typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : String(error)}`,
      );
    }
  }
}

export function createSupabaseAdapter(options: SupabaseAdapterOptions): SupabaseAdapter {
  return new SupabaseAdapter(options);
}

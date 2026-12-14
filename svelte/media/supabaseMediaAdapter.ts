// svelte/media/supabaseMediaAdapter.ts
import type { MediaAdapter, MediaAsset } from './types';
import { convertToModernImage, readImageDimensions, type ImageDimensions } from './imageFiles';

export interface SupabaseStorageBucketLike {
  upload(
    path: string,
    file: File | Blob,
    options?: { contentType?: string; upsert?: boolean },
  ): Promise<{ error: unknown }>;
  remove(paths: string[]): Promise<{ error: unknown }>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

export interface SupabaseStorageClientLike {
  storage: {
    from(bucket: string): SupabaseStorageBucketLike;
  };
}

export interface SupabaseMediaAdapterOptions {
  client: SupabaseStorageClientLike;
  bucket: string;
  folder?: string;
  key?: string;
  optimize?: boolean;
  maxWidth?: number;
  dimensions?: (file: File) => Promise<ImageDimensions>;
  convert?: (file: File) => Promise<File>;
}

interface StoredRecord {
  asset: MediaAsset;
  path?: string;
}

function describeError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

export class SupabaseMediaAdapter implements MediaAdapter {
  private readonly client: SupabaseStorageClientLike;
  private readonly bucket: string;
  private readonly folder: string;
  private readonly key: string;
  private readonly optimize: boolean;
  private readonly maxWidth: number;
  private readonly dimensions: (file: File) => Promise<ImageDimensions>;
  private readonly convert: (file: File) => Promise<File>;

  constructor(options: SupabaseMediaAdapterOptions) {
    if (!options?.client?.storage) {
      throw new Error('A Supabase client with storage support is required');
    }
    if (!options.bucket) {
      throw new Error('A storage bucket is required');
    }
    this.client = options.client;
    this.bucket = options.bucket;
    this.folder = (options.folder ?? 'media').replace(/^\/+|\/+$/g, '');
    this.key = options.key ?? 'venezia_media_library';
    this.optimize = options.optimize !== false;
    this.maxWidth = options.maxWidth ?? 1920;
    this.dimensions = options.dimensions ?? readImageDimensions;
    this.convert = options.convert ?? ((file) => convertToModernImage(file, this.maxWidth));
  }

  private read(): StoredRecord[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is StoredRecord => {
        if (!item || typeof item !== 'object') return false;
        const record = item as Record<string, unknown>;
        return record['asset'] !== null && typeof record['asset'] === 'object';
      });
    } catch {
      return [];
    }
  }

  private write(records: StoredRecord[]): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.key, JSON.stringify(records));
  }

  private bucketClient(): SupabaseStorageBucketLike {
    return this.client.storage.from(this.bucket);
  }

  async list(): Promise<MediaAsset[]> {
    return this.read().map((record) => record.asset);
  }

  async add(asset: Omit<MediaAsset, 'id'>): Promise<MediaAsset> {
    const next: MediaAsset = { id: crypto.randomUUID(), ...asset };
    this.write([{ asset: next }, ...this.read()]);
    return next;
  }

  async upload(file: File): Promise<MediaAsset> {
    const prepared = this.optimize ? await this.convert(file) : file;
    const dimensions = await this.dimensions(prepared);
    const id = crypto.randomUUID();
    const extension =
      prepared.type === 'image/webp'
        ? 'webp'
        : prepared.type === 'image/png'
          ? 'png'
          : prepared.type === 'image/avif'
            ? 'avif'
            : 'jpg';
    const path = `${this.folder}/${id}.${extension}`;
    const bucket = this.bucketClient();
    const { error } = await bucket.upload(path, prepared, {
      contentType: prepared.type || 'application/octet-stream',
      upsert: false,
    });
    if (error) {
      throw new Error(`Failed to upload media: ${describeError(error)}`);
    }

    const publicUrl = bucket.getPublicUrl(path).data.publicUrl;
    if (!publicUrl.startsWith('https://')) {
      throw new Error('Storage must return an https:// public URL');
    }

    const asset: MediaAsset = {
      id,
      src: publicUrl,
      alt: file.name.replace(/\.[^.]+$/, '') || 'Image',
      width: dimensions.width,
      height: dimensions.height,
      mime: prepared.type,
    };
    this.write([{ asset, path }, ...this.read()]);
    return asset;
  }

  async remove(id: string): Promise<void> {
    const records = this.read();
    const record = records.find((item) => item.asset.id === id);
    if (record?.path) {
      const { error } = await this.bucketClient().remove([record.path]);
      if (error) {
        throw new Error(`Failed to remove media: ${describeError(error)}`);
      }
    }
    this.write(records.filter((item) => item.asset.id !== id));
  }
}

export function createSupabaseMediaAdapter(
  options: SupabaseMediaAdapterOptions,
): SupabaseMediaAdapter {
  return new SupabaseMediaAdapter(options);
}

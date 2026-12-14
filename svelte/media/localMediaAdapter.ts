// svelte/media/localMediaAdapter.ts
import type { MediaAdapter, MediaAsset } from './types';

interface LocalMediaAdapterOptions {
  key?: string;
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

export class LocalMediaAdapter implements MediaAdapter {
  private readonly key: string;

  constructor(options: LocalMediaAdapterOptions = {}) {
    this.key = options.key ?? 'venezia_media_library';
  }

  private read(): MediaAsset[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is MediaAsset => {
        if (!item || typeof item !== 'object') return false;
        const asset = item as Record<string, unknown>;
        return (
          typeof asset['id'] === 'string' &&
          typeof asset['src'] === 'string' &&
          typeof asset['alt'] === 'string' &&
          typeof asset['width'] === 'number' &&
          typeof asset['height'] === 'number'
        );
      });
    } catch {
      return [];
    }
  }

  private write(assets: MediaAsset[]): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.key, JSON.stringify(assets));
  }

  async list(): Promise<MediaAsset[]> {
    return this.read();
  }

  async add(asset: Omit<MediaAsset, 'id'>): Promise<MediaAsset> {
    if (!isHttpsUrl(asset.src)) {
      throw new Error('Media URL must use https://');
    }
    if (!asset.alt.trim()) {
      throw new Error('Media alt text is required');
    }
    if (!Number.isFinite(asset.width) || asset.width <= 0) {
      throw new Error('Media width must be positive');
    }
    if (!Number.isFinite(asset.height) || asset.height <= 0) {
      throw new Error('Media height must be positive');
    }

    const next: MediaAsset = {
      id: crypto.randomUUID(),
      src: asset.src,
      alt: asset.alt,
      width: asset.width,
      height: asset.height,
      ...(asset.mime ? { mime: asset.mime } : {}),
    };
    this.write([next, ...this.read()]);
    return next;
  }

  async remove(id: string): Promise<void> {
    this.write(this.read().filter((asset) => asset.id !== id));
  }
}

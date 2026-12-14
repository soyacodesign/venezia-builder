// svelte/media/types.ts
export interface MediaAsset {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  mime?: string;
}

export interface MediaAdapter {
  list(): Promise<MediaAsset[]>;
  add?(asset: Omit<MediaAsset, 'id'>): Promise<MediaAsset>;
  upload?(file: File): Promise<MediaAsset>;
  remove?(id: string): Promise<void>;
}

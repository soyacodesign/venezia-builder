// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SupabaseMediaAdapter } from './supabaseMediaAdapter';

function createMockClient() {
  const upload = vi.fn(async (): Promise<{ error: unknown }> => ({ error: null }));
  const remove = vi.fn(async (): Promise<{ error: unknown }> => ({ error: null }));
  const getPublicUrl = vi.fn((path: string) => ({
    data: { publicUrl: `https://cdn.example.com/${path}` },
  }));
  const bucket = { upload, remove, getPublicUrl };
  const from = vi.fn(() => bucket);
  return { client: { storage: { from } }, upload, remove, getPublicUrl, from };
}

describe('svelte/media/SupabaseMediaAdapter', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('uploads files, stores metadata and removes objects', async () => {
    const mock = createMockClient();
    const adapter = new SupabaseMediaAdapter({
      client: mock.client,
      bucket: 'media',
      folder: 'gym',
      optimize: false,
      dimensions: async () => ({ width: 1200, height: 800 }),
    });
    const file = new File(['abc'], 'photo.jpg', { type: 'image/jpeg' });

    const asset = await adapter.upload(file);

    expect(mock.from).toHaveBeenCalledWith('media');
    expect(mock.upload).toHaveBeenCalledWith(
      expect.stringMatching(/^gym\/.+\.jpg$/),
      file,
      expect.objectContaining({ contentType: 'image/jpeg', upsert: false }),
    );
    expect(asset.src).toMatch(/^https:\/\/cdn\.example\.com\/gym\/.+\.jpg$/);
    expect(asset).toMatchObject({ alt: 'photo', width: 1200, height: 800 });
    expect(await adapter.list()).toHaveLength(1);

    await adapter.remove(asset.id);
    expect(mock.remove).toHaveBeenCalledTimes(1);
    expect(await adapter.list()).toEqual([]);
  });

  it('fails closed on upload errors', async () => {
    const mock = createMockClient();
    mock.upload.mockResolvedValueOnce({ error: { message: 'denied' } });
    const adapter = new SupabaseMediaAdapter({
      client: mock.client,
      bucket: 'media',
      optimize: false,
      dimensions: async () => ({ width: 10, height: 10 }),
    });

    await expect(
      adapter.upload(new File(['x'], 'photo.jpg', { type: 'image/jpeg' })),
    ).rejects.toThrow(/denied/);
    expect(await adapter.list()).toEqual([]);
  });
});

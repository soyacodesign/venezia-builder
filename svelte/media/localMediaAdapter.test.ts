// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { LocalMediaAdapter } from './localMediaAdapter';

describe('svelte/media/LocalMediaAdapter', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds, lists and removes HTTPS assets', async () => {
    const adapter = new LocalMediaAdapter({ key: 'test-media' });
    const asset = await adapter.add({
      src: 'https://example.com/image.jpg',
      alt: 'Gym floor',
      width: 1200,
      height: 800,
    });

    expect(asset.id).toBeTruthy();
    expect(await adapter.list()).toHaveLength(1);

    await adapter.remove(asset.id);
    expect(await adapter.list()).toEqual([]);
  });

  it('rejects insecure or incomplete assets', async () => {
    const adapter = new LocalMediaAdapter({ key: 'test-media' });
    await expect(
      adapter.add({ src: 'http://example.com/image.jpg', alt: 'Bad', width: 10, height: 10 }),
    ).rejects.toThrow(/https/);
    await expect(
      adapter.add({ src: 'https://example.com/a.jpg', alt: '', width: 10, height: 10 }),
    ).rejects.toThrow(/alt/);
    await expect(
      adapter.add({ src: 'https://example.com/a.jpg', alt: 'Bad', width: 0, height: 10 }),
    ).rejects.toThrow(/width/);
  });
});

import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import AudioRenderer from './audio/AudioRenderer.svelte';
import MapRenderer from './map/MapRenderer.svelte';

function expectNoRuntime(body: string): void {
  expect(body).not.toContain('<script');
  expect(body).not.toMatch(/\son[a-z]+\s*=/i);
}

describe('Audio and Map renderers (SSR, no JS)', () => {
  it('renders native audio with controls, captions track and caption', () => {
    const { body } = render(AudioRenderer, {
      props: {
        id: 'audio_1',
        content: {
          title: 'Our story',
          headingLevel: 2,
          audioUrl: 'https://example.com/story.mp3',
          captionsUrl: 'https://example.com/story.vtt',
          caption: 'Listen in.',
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-audio sb-audio_1"');
    expect(body).toMatch(/<h2[^>]*>Our story(?:<!---->)?<\/h2>/);
    expect(body).toContain('<audio class="sb-audio-player"');
    expect(body).toContain('controls');
    expect(body).toContain('preload="metadata"');
    expect(body).toContain('src="https://example.com/story.mp3"');
    expect(body).toContain('<track kind="captions" src="https://example.com/story.vtt"');
    expect(body).toContain('<figcaption');
    expect(body).toContain('Listen in.');
    expectNoRuntime(body);
  });

  it('renders map as address and safe outbound link without an iframe', () => {
    const { body } = render(MapRenderer, {
      props: {
        id: 'map_1',
        content: {
          title: 'Find us',
          headingLevel: 2,
          address: '123 Training Blvd, New York',
          linkText: 'Open in OpenStreetMap',
          linkUrl: 'https://www.openstreetmap.org/search?query=123+Training+Blvd',
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-map sb-map_1"');
    expect(body).toContain(
      '<address class="sb-map-address sb-type-body">123 Training Blvd, New York',
    );
    expect(body).toContain('href="https://www.openstreetmap.org/search?query=123+Training+Blvd"');
    expect(body).toContain('Open in OpenStreetMap');
    expect(body).not.toContain('target="_blank"');
    expect(body).not.toContain('<iframe');
    expect(body).not.toContain('<audio');
    expectNoRuntime(body);
  });
});

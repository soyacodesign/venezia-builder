import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import IconListRenderer from './icon_list/IconListRenderer.svelte';
import ImageBoxRenderer from './image_box/ImageBoxRenderer.svelte';
import IconRenderer from './icon/IconRenderer.svelte';
import SocialIconsRenderer from './social_icons/SocialIconsRenderer.svelte';
import TabsRenderer from './tabs/TabsRenderer.svelte';
import ToggleRenderer from './toggle/ToggleRenderer.svelte';
import AlertRenderer from './alert/AlertRenderer.svelte';
import ProgressRenderer from './progress/ProgressRenderer.svelte';
import StarRatingRenderer from './star_rating/StarRatingRenderer.svelte';
import VideoRenderer from './video/VideoRenderer.svelte';

function expectNoRuntime(body: string): void {
  expect(body).not.toContain('<script');
  expect(body).not.toMatch(/\son[a-z]+\s*=/i);
}

describe('P3 catalog renderers (SSR, no JS)', () => {
  it('renders icon list with semantic list, links and decorative icons', () => {
    const { body } = render(IconListRenderer, {
      props: {
        id: 'il_1',
        content: {
          title: 'Included',
          headingLevel: 2,
          subtitle: 'All benefits',
          items: [
            {
              id: 'i1',
              icon: 'check',
              text: 'All facilities',
              url: 'https://example.com/facilities',
            },
            { id: 'i2', text: 'No link item' },
          ],
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-icon_list sb-il_1"');
    expect(body).toMatch(/<h2[^>]*>Included(?:<!---->)?<\/h2>/);
    expect(body).toContain('<ul class="sb-icon_list-list">');
    expect(body).toContain('href="https://example.com/facilities"');
    expect(body).toContain('No link item');
    expect(body).toContain('<svg');
    expectNoRuntime(body);
  });

  it('renders image box with lazy image, heading, text and CTA', () => {
    const { body } = render(ImageBoxRenderer, {
      props: {
        id: 'ib_1',
        content: {
          image: {
            src: 'https://example.com/box.jpg',
            alt: 'Training floor',
            width: 800,
            height: 600,
          },
          title: 'Train with us',
          headingLevel: 2,
          text: 'Modern equipment',
          linkText: 'Learn more',
          linkUrl: 'https://example.com/more',
          align: 'center',
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-image_box sb-image_box--center sb-ib_1"');
    expect(body).toContain('<article class="sb-image_box-card">');
    expect(body).toContain('loading="lazy"');
    expect(body).toContain('decoding="async"');
    expect(body).toContain('width="800"');
    expect(body).toContain('height="600"');
    expect(body).toContain('alt="Training floor"');
    expect(body).toContain('href="https://example.com/more"');
    expectNoRuntime(body);
  });

  it('renders linked icon with accessible label and decorative fallback', () => {
    const linked = render(IconRenderer, {
      props: {
        id: 'icon_1',
        content: {
          icon: 'star',
          size: 'lg',
          align: 'center',
          linkLabel: 'Featured',
          linkUrl: 'https://example.com/featured',
        },
        styles: {},
        advanced: {},
      },
    }).body;

    expect(linked).toContain('class="sb-icon sb-icon--center sb-icon_1"');
    expect(linked).toContain('aria-label="Featured"');
    expect(linked).toContain('href="https://example.com/featured"');
    expect(linked).toContain('width="40"');
    expectNoRuntime(linked);

    const decorative = render(IconRenderer, {
      props: {
        id: 'icon_2',
        content: { icon: 'heart', size: 'sm', align: 'left' },
        styles: {},
        advanced: {},
      },
    }).body;

    expect(decorative).toContain('aria-hidden="true"');
    expect(decorative).not.toContain('href=');
    expectNoRuntime(decorative);
  });

  it('renders social icons as a list of safe links with labels', () => {
    const { body } = render(SocialIconsRenderer, {
      props: {
        id: 'social_1',
        content: {
          align: 'center',
          items: [
            { id: 's1', label: 'Website', icon: 'globe', url: 'https://example.com' },
            { id: 's2', label: 'Chat', icon: 'message-circle' },
          ],
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-social_icons sb-social_icons--center sb-social_1"');
    expect(body).toContain('<ul class="sb-social_icons-list">');
    expect(body).toContain('href="https://example.com"');
    expect(body).toContain('Website');
    expect(body).toContain('Chat');
    expect(body).toContain('<svg');
    expectNoRuntime(body);
  });

  it('renders CSS-only tabs as a radio group with panels', () => {
    const { body } = render(TabsRenderer, {
      props: {
        id: 'tabs_1',
        content: {
          items: [
            { id: 't1', title: 'First', content: 'First panel content' },
            { id: 't2', title: 'Second', content: 'Second panel content' },
          ],
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-tabs sb-tabs_1"');
    expect(body).toContain('class="sb-tabs-input"');
    expect(body).toContain('type="radio"');
    expect(body).toContain('name="sb-tabs-tabs_1"');
    expect(body).toContain('id="sb-tabs-tabs_1-0"');
    expect(body).toContain('for="sb-tabs-tabs_1-1"');
    expect(body).toContain('First panel content');
    expect(body).toContain('Second panel content');
    expectNoRuntime(body);
  });

  it('renders toggle items as native details with optional first-open state', () => {
    const { body } = render(ToggleRenderer, {
      props: {
        id: 'toggle_1',
        content: {
          openFirst: true,
          items: [
            { id: 'tg1', title: 'Question one', content: 'Answer one' },
            { id: 'tg2', title: 'Question two', content: 'Answer two' },
          ],
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-toggle sb-toggle_1"');
    expect(body).toContain('<details class="sb-toggle-item" open');
    expect(body).toContain('<summary class="sb-toggle-summary">Question one');
    expect(body).toContain('Answer two');
    expectNoRuntime(body);
  });

  it('renders alert variants as static notes', () => {
    const { body } = render(AlertRenderer, {
      props: {
        id: 'alert_1',
        content: { type: 'warning', title: 'Heads up', text: 'Closes on Friday.' },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-alert sb-alert_1"');
    expect(body).toContain('class="sb-alert-box sb-alert-box--warning"');
    expect(body).toContain('role="note"');
    expect(body).toContain('Heads up');
    expect(body).toContain('Closes on Friday.');
    expectNoRuntime(body);
  });

  it('renders progress with a clamped native progress element', () => {
    const { body } = render(ProgressRenderer, {
      props: {
        id: 'progress_1',
        content: { title: 'Campaign', value: 120 },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-progress sb-progress_1"');
    expect(body).toContain('<progress');
    expect(body).toContain('max="100"');
    expect(body).toContain('value="100"');
    expect(body).toContain('100%');
    expectNoRuntime(body);
  });

  it('renders star rating with accessible value and rounded stars', () => {
    const { body } = render(StarRatingRenderer, {
      props: {
        id: 'rating_1',
        content: { rating: 3, align: 'center', caption: 'Great place' },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-star_rating sb-star_rating--center sb-rating_1"');
    expect(body).toContain('role="img"');
    expect(body).toContain('aria-label="3 out of 5 stars"');
    expect(body.match(/is-active/g)).toHaveLength(3);
    expect(body).toContain('Great place');
    expectNoRuntime(body);
  });

  it('renders native video with poster, captions and ratio class', () => {
    const { body } = render(VideoRenderer, {
      props: {
        id: 'video_1',
        content: {
          title: 'Gym tour',
          headingLevel: 2,
          videoUrl: 'https://example.com/tour.mp4',
          posterUrl: 'https://example.com/poster.jpg',
          captionsUrl: 'https://example.com/tour.vtt',
          caption: 'Take a look around.',
          aspectRatio: '4:3',
        },
        styles: {},
        advanced: {},
      },
    });

    expect(body).toContain('class="sb-video sb-video--4-3 sb-video_1"');
    expect(body).toContain('<video');
    expect(body).toContain('controls');
    expect(body).toContain('preload="metadata"');
    expect(body).toContain('poster="https://example.com/poster.jpg"');
    expect(body).toContain('src="https://example.com/tour.mp4"');
    expect(body).toContain('<track kind="captions" src="https://example.com/tour.vtt"');
    expect(body).toContain('<figcaption');
    expect(body).not.toContain('<iframe');
    expectNoRuntime(body);
  });

  it('renders privacy-enhanced video embeds with allowlisted URLs and no scripts', () => {
    const youtube = render(VideoRenderer, {
      props: {
        id: 'video_embed_1',
        content: {
          title: 'YouTube tour',
          source: 'youtube-nocookie',
          videoId: 'dQw4w9WgXcQ',
          videoUrl: 'https://example.com/ignored.mp4',
          aspectRatio: '16:9',
        },
        styles: {},
        advanced: {},
      },
    }).body;

    expect(youtube).toContain('class="sb-video sb-video--16-9 sb-video_embed_1"');
    expect(youtube).toContain('<iframe');
    expect(youtube).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0"');
    expect(youtube).toContain('title="YouTube tour"');
    expect(youtube).toContain('loading="lazy"');
    expect(youtube).toContain('referrerpolicy="strict-origin-when-cross-origin"');
    expect(youtube).toContain('allowfullscreen');
    expect(youtube).not.toContain('<video');
    expectNoRuntime(youtube);

    const vimeo = render(VideoRenderer, {
      props: {
        id: 'video_embed_2',
        content: {
          title: 'Vimeo tour',
          source: 'vimeo',
          videoId: '76979871',
          aspectRatio: '4:3',
        },
        styles: {},
        advanced: {},
      },
    }).body;

    expect(vimeo).toContain('src="https://player.vimeo.com/video/76979871?dnt=1"');
    expect(vimeo).toContain('class="sb-video sb-video--4-3 sb-video_embed_2"');
    expect(vimeo).toContain('title="Vimeo tour"');
    expectNoRuntime(vimeo);

    const invalid = render(VideoRenderer, {
      props: {
        id: 'video_embed_3',
        content: {
          title: 'Invalid embed',
          source: 'youtube-nocookie',
          videoId: 'bad<>',
          videoUrl: 'https://example.com/ignored.mp4',
        },
        styles: {},
        advanced: {},
      },
    }).body;

    expect(invalid).not.toContain('<iframe');
    expect(invalid).not.toContain('<video');
  });
});

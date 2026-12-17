// SSR tests for the v3 widget set
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import HeadingRenderer from './heading/HeadingRenderer.svelte';
import TextRenderer from './text/TextRenderer.svelte';
import ButtonRenderer from './button/ButtonRenderer.svelte';
import ImageRenderer from './image/ImageRenderer.svelte';
import DividerRenderer from './divider/DividerRenderer.svelte';
import SpacerRenderer from './spacer/SpacerRenderer.svelte';
import NavbarRenderer from './navbar/NavbarRenderer.svelte';
import ColumnsRenderer from './columns/ColumnsRenderer.svelte';
import IconBoxRenderer from './icon_box/IconBoxRenderer.svelte';
import CarouselRenderer from './carousel/CarouselRenderer.svelte';
import CtaRenderer from './cta/CtaRenderer.svelte';
import StatsRenderer from './stats/StatsRenderer.svelte';
import TeamRenderer from './team/TeamRenderer.svelte';

describe('v3 widgets (SSR)', () => {
  it('heading renders the requested level', () => {
    const body = render(HeadingRenderer, {
      props: { id: 'widget-1', content: { text: 'Hello', headingLevel: 3 } },
    }).body;
    expect(body).toMatch(/<h3[^>]*>Hello/);
    expect(body).toContain('sb-heading');
  });

  it('heading renders a safe link around the heading when link is set', () => {
    const body = render(HeadingRenderer, {
      props: {
        id: 'widget-1',
        content: { text: 'Learn more', headingLevel: 2, link: 'https://example.com/learn' },
      },
    }).body;
    expect(body).toContain('href="https://example.com/learn"');
    expect(body).toContain('sb-heading-link');
    expect(body).toMatch(/<h2[^>]*>.*Learn more/);
  });

  it('renderers apply visibility and animation classes from advanced props', () => {
    const body = render(HeadingRenderer, {
      props: {
        id: 'widget-1',
        content: { text: 'Hello' },
        advanced: {
          customClass: 'mine',
          visibility: { hideOnTablet: true, hideOnMobile: true },
          animation: 'fade-up',
        },
      },
    }).body;
    expect(body).toContain('mine');
    expect(body).toContain('sb-hide-tablet');
    expect(body).toContain('sb-hide-mobile');
    expect(body).toContain('sb-anim-fade-up');
  });

  it('text renders a paragraph', () => {
    const body = render(TextRenderer, {
      props: { id: 'widget-1', content: { text: 'Some copy' } },
    }).body;
    expect(body).toMatch(/<p[^>]*>Some copy/);
    expect(body).toContain('sb-text');
  });

  it('button renders a link with variant', () => {
    const body = render(ButtonRenderer, {
      props: {
        id: 'widget-1',
        content: {
          label: 'Join',
          url: 'https://example.com/join',
          variant: 'secondary',
        },
      },
    }).body;
    expect(body).toContain('href="https://example.com/join"');
    expect(body).toContain('sb-button-link--secondary');
  });

  it('image renders width, height, alt and caption', () => {
    const body = render(ImageRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Gym',
          image: {
            src: 'https://example.com/gym.jpg',
            alt: 'Weight room',
            width: 1200,
            height: 800,
          },
          caption: 'Main floor',
        },
      },
    }).body;
    expect(body).toContain('src="https://example.com/gym.jpg"');
    expect(body).toContain('alt="Weight room"');
    expect(body).toContain('width="1200"');
    expect(body).toContain('height="800"');
    expect(body).toContain('Main floor');
  });

  it('divider renders a semantic hr', () => {
    const body = render(DividerRenderer, {
      props: { id: 'widget-1', content: { style: 'dashed' } },
    }).body;
    expect(body).toContain('<hr');
    expect(body).toContain('sb-divider-line--dashed');
  });

  it('spacer is decorative and sized', () => {
    const body = render(SpacerRenderer, {
      props: { id: 'widget-1', content: { size: 'lg' } },
    }).body;
    expect(body).toContain('sb-spacer--lg');
    expect(body).toContain('aria-hidden="true"');
  });

  it('navbar renders brand, links and CTA', () => {
    const body = render(NavbarRenderer, {
      props: {
        id: 'widget-1',
        content: {
          brand: 'Venezia',
          links: [{ id: 'n1', label: 'Home', url: 'https://example.com' }],
          ctaText: 'Join',
          ctaUrl: 'https://example.com/join',
          sticky: true,
        },
      },
    }).body;
    expect(body).toContain('<header');
    expect(body).toContain('sb-navbar--sticky');
    expect(body).toContain('type="checkbox"');
    expect(body).toContain('sb-navbar-toggle');
    expect(body).toContain('Venezia');
    expect(body).toContain('href="https://example.com"');
    expect(body).toContain('Join');
    expect(body).not.toContain('<script');
  });

  it('columns renders section heading and column cards', () => {
    const body = render(ColumnsRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Services',
          items: [
            {
              id: 'c1',
              title: 'Coaching',
              text: 'One',
              buttonText: 'Go',
              buttonUrl: 'https://example.com',
            },
            { id: 'c2', title: 'Classes', text: 'Two' },
          ],
        },
      },
    }).body;
    expect(body).toMatch(/<h2[^>]*>Services/);
    expect(body.match(/<article/g)?.length).toBe(2);
    expect(body).toContain('Coaching');
  });

  it('icon box renders icon, heading and link', () => {
    const body = render(IconBoxRenderer, {
      props: {
        id: 'widget-1',
        content: {
          icon: 'star',
          title: 'Personal coaching',
          headingLevel: 2,
          text: 'Built around your goals.',
          linkText: 'Learn more',
          linkUrl: 'https://example.com/coaching',
        },
      },
    }).body;
    expect(body).toContain('sb-icon_box-icon');
    expect(body).toMatch(/<h2[^>]*>Personal coaching/);
    expect(body).toContain('href="https://example.com/coaching"');
  });

  it('carousel renders scrollable slides with lazy images', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Inside our space',
          items: [
            {
              id: 's1',
              title: 'Training floor',
              imageUrl: 'https://example.com/floor.jpg',
              imageAlt: 'Weight room',
              imageWidth: 1200,
              imageHeight: 800,
            },
            {
              id: 's2',
              title: 'Cardio zone',
              imageUrl: 'https://example.com/cardio.jpg',
              imageAlt: 'Cardio area',
              imageWidth: 1200,
              imageHeight: 800,
            },
          ],
        },
      },
    }).body;
    expect(body).toContain('sb-carousel-track');
    expect(body.match(/sb-carousel-slide"/g)?.length).toBe(2);
    expect(body).toContain('loading="lazy"');
    expect(body).toContain('decoding="async"');
    expect(body).toContain('sb-carousel--manual');
  });

  it('carousel autoplay config emits marquee variables and accessible clones', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-carousel',
        content: {
          title: 'Inside our space',
          slidesPerView: 3,
          gap: '2rem',
          autoplay: true,
          pauseOnHover: true,
          autoplaySpeed: 5000,
          direction: 'right',
          items: [
            { id: 's1', title: 'One', text: 'First' },
            { id: 's2', title: 'Two', text: 'Second' },
          ],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--autoplay');
    expect(body).toContain('sb-carousel--pause-on-hover');
    expect(body).toContain('--sb-carousel-cols: 3');
    expect(body).toContain('--sb-carousel-cols-tablet: 3');
    expect(body).toContain('--sb-carousel-gap: 2rem');
    expect(body).toContain('--sb-carousel-direction: reverse');
    expect(body).toContain('sb-carousel-slide--clone');
    expect(body).toContain('aria-hidden="true"');
  });

  it('carousel clamps responsive slides, gap and speed settings', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-carousel-clamped',
        content: {
          title: 'Inside our space',
          slidesPerView: 99,
          slidesPerViewTablet: 2,
          slidesPerViewMobile: 1,
          gap: 'calc(1px)',
          autoplay: false,
          autoplaySpeed: 999999,
          items: [{ id: 's1', title: 'One' }],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--manual');
    expect(body).toContain('--sb-carousel-cols: 10');
    expect(body).toContain('--sb-carousel-cols-tablet: 2');
    expect(body).toContain('--sb-carousel-cols-mobile: 1');
    expect(body).toContain('--sb-carousel-gap: 1rem');
    expect(body).not.toContain('sb-carousel-slide--clone');
    expect(body).not.toContain('aria-hidden="true"');
  });

  it('carousel renders CSS-only arrows and dots in manual mode', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-nav',
        content: {
          title: 'Inside our space',
          autoplay: false,
          arrowsPosition: 'outside',
          dotsPosition: 'inside',
          arrowsSize: '3rem',
          dotsSize: '8px',
          dotsGap: '6px',
          navigation: 'both',
          items: [
            { id: 's1', title: 'One' },
            { id: 's2', title: 'Two' },
            { id: 's3', title: 'Three' },
          ],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--manual');
    expect(body).not.toContain('sb-carousel--autoplay');
    expect(body).not.toContain('sb-carousel-slide--clone');
    expect(body).toContain('sb-carousel--arrows');
    expect(body).toContain('sb-carousel--arrows-outside');
    expect(body).toContain('sb-carousel--dots');
    expect(body).not.toContain('sb-carousel--dots-outside');
    expect(body).toContain('--sb-carousel-arrow-size: 3rem');
    expect(body).toContain('--sb-carousel-dot-size: 8px');
    expect(body).toContain('--sb-carousel-dot-gap: 6px');
    expect(body).toContain('id="sb-carousel-widget-nav-slide-1"');
    expect(body).toContain('href="#sb-carousel-widget-nav-slide-2"');
    expect(body).toContain('aria-label="Previous slide"');
    expect(body).toContain('aria-label="Next slide"');
    expect(body).toContain('aria-label="Go to slide 3"');
    expect(body.match(/aria-current="true"/g)?.length).toBe(3);
  });

  it('carousel navigation can be dots-only and clamps sizes', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-dots',
        content: {
          title: 'Inside our space',
          autoplay: false,
          navigation: 'dots',
          arrowsSize: 'calc(1px)',
          dotsSize: 'not-a-length',
          dotsGap: '999999999999999999999999999999999999999rem',
          items: [
            { id: 's1', title: 'One' },
            { id: 's2', title: 'Two' },
          ],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--manual');
    expect(body).toContain('sb-carousel--dots');
    expect(body).not.toContain('sb-carousel--arrows');
    expect(body).not.toContain('sb-carousel-arrow--');
    expect(body).toContain('--sb-carousel-dot-size: 0.625rem');
    expect(body).toContain('--sb-carousel-dot-gap: 0.5rem');
    expect(body).toContain('aria-current="true"');
  });

  it('carousel keeps autoplay marquee with navigation controls and unique slide ids', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-auto-nav',
        content: {
          title: 'Inside our space',
          slidesPerView: 4,
          autoplay: true,
          navigation: 'both',
          items: [
            { id: 's1', title: 'One' },
            { id: 's2', title: 'Two' },
          ],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--autoplay');
    expect(body).toContain('sb-carousel--arrows');
    expect(body).toContain('sb-carousel--dots');
    expect(body).toContain('sb-carousel-slide--clone');
    expect(body).toContain('sb-carousel-autonav');
    expect(body).toContain('href="#sb-carousel-widget-auto-nav-slide-2"');
    expect(body).toContain('aria-current="true"');
    expect(body.match(/id="sb-carousel-widget-auto-nav-slide-1"/g)?.length).toBe(1);
    expect(body.match(/id="sb-carousel-widget-auto-nav-slide-2"/g)?.length).toBe(1);
  });

  it('carousel without navigation keeps autoplay marquee', () => {
    const body = render(CarouselRenderer, {
      props: {
        id: 'widget-auto',
        content: {
          title: 'Inside our space',
          autoplay: true,
          navigation: 'none',
          items: [
            { id: 's1', title: 'One' },
            { id: 's2', title: 'Two' },
          ],
        },
      },
    }).body;

    expect(body).toContain('sb-carousel--autoplay');
    expect(body).not.toContain('sb-carousel-nav');
  });

  it('cta renders a heading, subtitle and button', () => {
    const body = render(CtaRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Ready to start training?',
          subtitle: 'Join today.',
          ctaText: 'Join Now',
          ctaUrl: 'https://example.com/join',
        },
      },
    }).body;
    expect(body).toContain('sb-cta-card');
    expect(body).toMatch(/<h2[^>]*>Ready to start training\?/);
    expect(body).toContain('href="https://example.com/join"');
  });

  it('stats renders semantic value and label pairs', () => {
    const body = render(StatsRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Results',
          items: [
            { id: 'st1', value: '500+', label: 'Active members' },
            { id: 'st2', value: '12', label: 'Coaches' },
          ],
        },
      },
    }).body;
    expect(body).toContain('<dl');
    expect(body.match(/<dt/g)?.length).toBe(2);
    expect(body).toContain('500+');
    expect(body).toContain('Active members');
  });

  it('team renders member cards with lazy portraits', () => {
    const body = render(TeamRenderer, {
      props: {
        id: 'widget-1',
        content: {
          title: 'Meet the coaches',
          items: [
            {
              id: 't1',
              name: 'Alex Rivera',
              role: 'Head Coach',
              imageUrl: 'https://example.com/alex.jpg',
              imageAlt: 'Alex portrait',
              imageWidth: 800,
              imageHeight: 800,
            },
          ],
        },
      },
    }).body;
    expect(body).toMatch(/<h2[^>]*>Meet the coaches/);
    expect(body).toContain('Alex Rivera');
    expect(body).toContain('Head Coach');
    expect(body).toContain('loading="lazy"');
  });
});

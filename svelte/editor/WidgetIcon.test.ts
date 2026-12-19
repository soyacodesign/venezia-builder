// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import WidgetIcon from './WidgetIcon.svelte';
import { allBlocks } from './widgetCatalog';

describe('WidgetIcon', () => {
  it('renders a unique blueprint pictogram with terracotta accent for every built-in widget', () => {
    expect(allBlocks).toHaveLength(35);
    const seen = new Map<string, string>();

    for (const block of allBlocks) {
      const { container, unmount } = render(WidgetIcon, {
        props: { type: block.type, icon: block.icon },
      });
      const svg = container.querySelector('svg.vz-widget-icon');
      expect(svg, block.type).not.toBeNull();
      expect(svg?.getAttribute('width')).toBe('18');
      expect(svg?.getAttribute('height')).toBe('18');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.querySelector('.acc, .acc-stroke'), block.type).not.toBeNull();

      const markup = svg?.innerHTML ?? '';
      expect(markup.length, block.type).toBeGreaterThan(0);
      expect(seen.has(markup), `duplicate pictogram: ${block.type} / ${seen.get(markup)}`).toBe(
        false,
      );
      seen.set(markup, block.type);
      unmount();
    }

    expect(seen.size).toBe(35);
  });

  it('keeps the requested size for custom icons', () => {
    const { container } = render(WidgetIcon, {
      props: { type: 'heading', icon: 'heading', size: 22 },
    });

    const svg = container.querySelector('svg.vz-widget-icon');
    expect(svg?.getAttribute('width')).toBe('22');
    expect(svg?.getAttribute('height')).toBe('22');
  });

  it('falls back to Lucide for pack blocks and unknown icon keys', () => {
    const pack = render(WidgetIcon, {
      props: { type: 'promo_panel', icon: 'megaphone', size: 22 },
    });
    const packSvg = pack.container.querySelector('svg');
    expect(packSvg?.classList.contains('lucide-megaphone')).toBe(true);
    expect(packSvg?.getAttribute('width')).toBe('22');
    expect(packSvg?.getAttribute('height')).toBe('22');

    const unknown = render(WidgetIcon, {
      props: { type: 'promo_panel', icon: 'not-a-real-icon' },
    });
    const unknownSvg = unknown.container.querySelector('svg');
    expect(unknownSvg?.classList.contains('lucide-box')).toBe(true);
  });
});

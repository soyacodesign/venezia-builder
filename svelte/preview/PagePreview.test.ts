// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { blockRegistry } from '../../core/blocks/registry';
import PagePreview from './PagePreview.svelte';

function pageWithHero(title = 'Preview Hero') {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks.push({
    id: 'hero_1',
    type: 'hero',
    content: { ...structuredClone(blockRegistry.hero!.defaults), title },
    styles: {},
  });
  return page;
}

describe('svelte/preview/PagePreview', () => {
  it('renders a sandboxed srcdoc iframe with the page markup and responsive widths', () => {
    const page = pageWithHero();
    const desktop = render(PagePreview, { props: { page } });
    const iframe = desktop.container.querySelector('iframe');

    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('title')).toBe('Page preview');
    expect(iframe?.getAttribute('sandbox')).toBe('');
    expect(iframe?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(iframe?.className).toContain('preview-frame--desktop');
    expect(iframe?.getAttribute('style')).toContain('width: 1200px');
    const srcdoc = iframe?.getAttribute('srcdoc') ?? '';
    expect(srcdoc).toContain('Preview Hero');
    expect(srcdoc).toContain('<style>');
    expect(srcdoc).toContain(':root');
    expect(srcdoc.trimStart().toLowerCase()).toMatch(/^<!doctype html>/);

    const tablet = render(PagePreview, { props: { page, device: 'tablet' } });
    const tabletFrame = tablet.container.querySelector('iframe');
    expect(tabletFrame?.className).toContain('preview-frame--tablet');
    expect(tabletFrame?.getAttribute('style')).toContain('width: 768px');

    const mobile = render(PagePreview, { props: { page, device: 'mobile' } });
    const mobileFrame = mobile.container.querySelector('iframe');
    expect(mobileFrame?.className).toContain('preview-frame--mobile');
    expect(mobileFrame?.getAttribute('style')).toContain('width: 390px');
  });

  it('uses a consumer preview URL instead of srcdoc when provided', () => {
    const page = pageWithHero();
    const { container } = render(PagePreview, {
      props: { page, previewUrl: '/preview/home', title: 'Custom preview' },
    });
    const iframe = container.querySelector('iframe');

    expect(iframe?.getAttribute('src')).toBe('/preview/home');
    expect(iframe?.getAttribute('srcdoc')).toBeNull();
    expect(iframe?.getAttribute('title')).toBe('Custom preview');
  });

  it('refreshes the srcdoc when the page prop changes', async () => {
    const initial = render(PagePreview, { props: { page: pageWithHero('First title') } });
    const iframe = initial.container.querySelector('iframe');
    expect(iframe?.getAttribute('srcdoc')).toContain('First title');

    await initial.rerender({ page: pageWithHero('Updated title') });

    expect(iframe?.getAttribute('srcdoc')).toContain('Updated title');
    expect(iframe?.getAttribute('srcdoc')).not.toContain('First title');
  });
});

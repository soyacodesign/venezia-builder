// core/page/defaultPage.test.ts
import { describe, it, expect } from 'vitest';
import { createDefaultPage } from './defaultPage';
import type { GlobalSettings } from '../types/global';

describe('core/page/defaultPage', () => {
  const settings: GlobalSettings = {
    colors: [{ id: 'primary', name: 'Primary', value: '#ff5500' }],
    fonts: [
      { id: 'heading', name: 'Heading', family: 'Inter', fallback: 'sans-serif', weights: [700] },
    ],
    typographyPresets: {
      heading: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2rem' },
        weight: 700,
        lineHeight: '1.2',
        letterSpacing: '0',
      },
      body: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1rem' },
        weight: 400,
        lineHeight: '1.5',
        letterSpacing: '0',
      },
      accent: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1rem' },
        weight: 700,
        lineHeight: '1.2',
        letterSpacing: '0',
      },
    },
    layout: {
      containerWidth: 1200,
      sectionGap: '2rem',
      breakpoints: { tablet: 768, mobile: 480 },
    },
    borderRadius: '4px',
  };

  it('createDefaultPage produce SavedPage válido con blocks vacíos y seo predeterminado', () => {
    const page = createDefaultPage(settings);

    expect(page.globalSettings).toBe(settings);
    expect(page.blocks).toEqual([]);
    expect(page.seo).toEqual({
      title: '',
      description: '',
      og: {
        title: '',
        description: '',
      },
      jsonLd: [],
    });
  });
});

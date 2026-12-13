// core/page/defaultSettings.ts
import type { GlobalSettings } from '../types/global.js';

export function createDefaultSettings(): GlobalSettings {
  return {
    colors: [
      { id: 'primary', name: 'Primary', value: '#2563eb' },
      { id: 'secondary', name: 'Secondary', value: '#475569' },
      { id: 'background', name: 'Background', value: '#ffffff' },
      { id: 'text', name: 'Text', value: '#0f172a' },
    ],
    fonts: [
      {
        id: 'heading',
        name: 'Heading Font',
        family: 'system-ui',
        fallback: 'sans-serif',
        weights: [600, 700],
      },
      {
        id: 'body',
        name: 'Body Font',
        family: 'system-ui',
        fallback: 'sans-serif',
        weights: [400, 500],
      },
    ],
    typographyPresets: {
      heading: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2.25rem', tablet: '1.875rem', mobile: '1.5rem' },
        weight: 700,
        lineHeight: '1.25',
        letterSpacing: '-0.025em',
      },
      body: {
        font: { source: 'global', tokenId: 'body' },
        size: { desktop: '1rem', mobile: '0.875rem' },
        weight: 400,
        lineHeight: '1.5',
        letterSpacing: '0',
      },
      accent: {
        font: { source: 'global', tokenId: 'body' },
        size: { desktop: '0.875rem' },
        weight: 600,
        lineHeight: '1.25',
        letterSpacing: '0.05em',
      },
    },
    layout: {
      containerWidth: 1200,
      sectionGap: '4rem',
      breakpoints: { tablet: 768, mobile: 480 },
    },
    borderRadius: '0.375rem',
  };
}

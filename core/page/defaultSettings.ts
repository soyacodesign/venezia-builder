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
      h1: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2.5rem', tablet: '2rem', mobile: '1.75rem' },
        weight: 700,
        lineHeight: '1.15',
        letterSpacing: '-0.025em',
      },
      h2: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2rem', tablet: '1.75rem', mobile: '1.5rem' },
        weight: 700,
        lineHeight: '1.2',
        letterSpacing: '-0.02em',
      },
      h3: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1.75rem', tablet: '1.5rem', mobile: '1.25rem' },
        weight: 600,
        lineHeight: '1.25',
        letterSpacing: '-0.01em',
      },
      h4: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1.5rem', tablet: '1.25rem', mobile: '1.125rem' },
        weight: 600,
        lineHeight: '1.3',
        letterSpacing: '0',
      },
      h5: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1.25rem', tablet: '1.125rem', mobile: '1rem' },
        weight: 600,
        lineHeight: '1.35',
        letterSpacing: '0',
      },
      h6: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '1.125rem', tablet: '1rem', mobile: '0.95rem' },
        weight: 600,
        lineHeight: '1.4',
        letterSpacing: '0.01em',
      },
      button: {
        font: { source: 'global', tokenId: 'body' },
        size: { desktop: '1rem', mobile: '0.9375rem' },
        weight: 600,
        lineHeight: '1.2',
        letterSpacing: '0.01em',
      },
    },
    layout: {
      containerWidth: 1200,
      sectionGap: '4rem',
      breakpoints: { tablet: 768, mobile: 480 },
    },
    borderRadius: '0.375rem',
    background: {
      color: { source: 'global', tokenId: 'background' },
    },
  };
}

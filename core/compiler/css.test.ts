// core/compiler/css.test.ts
import { describe, it, expect } from 'vitest';
import {
  collectUsedGlobalTokenIds,
  compileGlobalCss,
  compileBlockCss,
  compileVisibilityCss,
  resolveColor,
  resolveFont,
  formatFontFamily,
  InvalidIdentifierError,
} from './css';
import type { GlobalSettings, StyleProps } from '../types';

describe('core/compiler/css', () => {
  const baseSettings: GlobalSettings = {
    colors: [
      { id: 'primary', name: 'Primary', value: '#ff5500' },
      { id: 'secondary', name: 'Secondary', value: 'rgb(0, 100, 200)' },
    ],
    fonts: [
      {
        id: 'heading',
        name: 'Heading',
        family: 'Inter',
        fallback: 'sans-serif',
        weights: [600, 700],
      },
      { id: 'body', name: 'Body', family: 'Roboto', fallback: 'sans-serif', weights: [400] },
    ],
    typographyPresets: {
      heading: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2.5rem' },
        weight: 700,
        lineHeight: '1.2',
        letterSpacing: '-0.02em',
      },
      body: {
        font: { source: 'global', tokenId: 'body' },
        size: { desktop: '1rem' },
        weight: 400,
        lineHeight: '1.5',
        letterSpacing: '0',
      },
      accent: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '0.875rem' },
        weight: 600,
        lineHeight: '1.4',
        letterSpacing: '0.05em',
      },
    },
    layout: {
      containerWidth: 1200,
      sectionGap: '4rem',
      breakpoints: { tablet: 768, mobile: 480 },
    },
    borderRadius: '8px',
  };

  it('resolveColor: token -> var(--sb-c-*); custom -> literal validado', () => {
    expect(resolveColor({ source: 'global', tokenId: 'primary' }, baseSettings)).toBe(
      'var(--sb-c-primary)',
    );
    expect(resolveColor({ source: 'custom', value: '#123456' }, baseSettings)).toBe('#123456');
  });

  it('resolveColor: tokenId inexistente -> null', () => {
    expect(resolveColor({ source: 'global', tokenId: 'nonexistent' }, baseSettings)).toBeNull();
  });

  it('resolveFont: token -> var(--sb-f-*); custom -> comillado/escapado (genéricos sin comillas)', () => {
    expect(resolveFont({ source: 'global', tokenId: 'heading' }, baseSettings)).toBe(
      'var(--sb-f-heading)',
    );
    expect(resolveFont({ source: 'custom', value: 'Open Sans' }, baseSettings)).toBe('"Open Sans"');
    expect(resolveFont({ source: 'custom', value: 'sans-serif' }, baseSettings)).toBe('sans-serif');
  });

  it('resolveFont: tokenId inexistente -> null', () => {
    expect(resolveFont({ source: 'global', tokenId: 'unknown' }, baseSettings)).toBeNull();
  });

  it('formatFontFamily: escape incondicional, strips de control y genéricos sin comillas', () => {
    expect(formatFontFamily('sans-serif')).toBe('sans-serif');
    expect(formatFontFamily('Monospace')).toBe('monospace');
    expect(formatFontFamily('"Inter", sans-serif')).toBe('"Inter", sans-serif');
    expect(formatFontFamily('Inter, "Open Sans", serif')).toBe('"Inter", "Open Sans", serif');
    expect(formatFontFamily('evil\\font"name')).toBe('"evilfontname"');
    expect(formatFontFamily('\x00\x1fInter\x7f')).toBe('"Inter"');
    expect(formatFontFamily('   ')).toBe('');
  });

  it('compileGlobalCss: genera variables :root correctamente', () => {
    const css = compileGlobalCss(baseSettings);
    expect(css).toContain(':root {');
    expect(css).toContain('--sb-c-primary: #ff5500;');
    expect(css).toContain('--sb-c-secondary: rgb(0, 100, 200);');
    expect(css).toContain('--sb-f-heading: "Inter", sans-serif;');
    expect(css).toContain('--sb-border-radius: 8px;');
    expect(css).toContain('--sb-container-width: 1200px;');
    expect(css).toContain('--sb-section-gap: 4rem;');
  });

  it('collectUsedGlobalTokenIds extracts color and font references from CSS', () => {
    const refs = collectUsedGlobalTokenIds(
      '.a{color:var(--sb-c-primary,#111);background:var(--sb-c-secondary);font-family:var(--sb-f-heading,"Inter",sans-serif)}.b{color:var(--sb-c-primary)}',
    );
    expect([...refs.colorIds].sort()).toEqual(['primary', 'secondary']);
    expect([...refs.fontIds]).toEqual(['heading']);
  });

  it('compileGlobalCss with options prunes unreferenced colors/fonts and keeps internal references', () => {
    const settings: GlobalSettings = {
      ...baseSettings,
      colors: [...baseSettings.colors, { id: 'unused', name: 'Unused', value: '#123456' }],
      fonts: [
        ...baseSettings.fonts,
        {
          id: 'unusedFont',
          name: 'Unused Font',
          family: 'Lato',
          fallback: 'sans-serif',
          weights: [400],
        },
      ],
      background: {
        color: { source: 'global', tokenId: 'secondary' },
      },
    };
    const full = compileGlobalCss(settings);
    expect(full).toContain('--sb-c-unused');
    expect(full).toContain('--sb-f-unusedFont');

    const css = compileGlobalCss(settings, {
      usedColorIds: new Set(['primary']),
      usedFontIds: new Set(),
    });
    expect(css).toContain('--sb-c-primary');
    expect(css).toContain('--sb-c-secondary');
    expect(css).not.toContain('--sb-c-unused');
    expect(css).toContain('--sb-f-heading');
    expect(css).toContain('--sb-f-body');
    expect(css).not.toContain('--sb-f-unusedFont');
    expect(css).toContain('--sb-page-bg-color: var(--sb-c-secondary);');
  });

  it('compileGlobalCss con fallback malicioso (regresión C1 en emisor): escapa y no escapa del bloque :root', () => {
    const maliciousSettings: GlobalSettings = {
      ...baseSettings,
      fonts: [
        {
          id: 'heading',
          name: 'Heading',
          family: 'Inter',
          fallback: 'sans-serif; } body{background:url(https://evil.example/x)}',
          weights: [700],
        },
      ],
    };
    const css = compileGlobalCss(maliciousSettings);
    // Debe salir envuelto en comillas como string literal de font-family
    expect(css).toContain(
      '--sb-f-heading: "Inter", "sans-serif; } body{background:url(https://evil.example/x)}";',
    );
    expect(css.startsWith(':root {\n')).toBe(true);
    expect(css.endsWith('\n}')).toBe(true);
    expect(css).not.toContain('\nbody{');
    expect(css).not.toContain('\n  body{');
  });

  it('compileGlobalCss emite el fondo global en variables y en body', () => {
    const settings: GlobalSettings = {
      ...baseSettings,
      background: {
        color: { source: 'global', tokenId: 'primary' },
        gradient: {
          from: { source: 'custom', value: '#000000' },
          to: { source: 'global', tokenId: 'secondary' },
          angle: 45,
        },
      },
    };

    const css = compileGlobalCss(settings);

    expect(css).toContain('--sb-page-bg-color: var(--sb-c-primary);');
    expect(css).toContain(
      '--sb-page-bg-image: linear-gradient(45deg, #000000, var(--sb-c-secondary));',
    );
    expect(css).toMatch(
      /body \{[\s\S]*background-color: var\(--sb-page-bg-color\);[\s\S]*background-image: var\(--sb-page-bg-image\);/,
    );
    expect(css).toContain('font-family: var(--sb-type-body-font, inherit);');
  });

  it('compileGlobalCss omite fondo ausente o inválido', () => {
    expect(compileGlobalCss(baseSettings)).not.toContain('--sb-page-bg');

    const invalid: GlobalSettings = {
      ...baseSettings,
      background: {
        color: { source: 'global', tokenId: 'missing' },
        gradient: {
          from: { source: 'custom', value: 'not-a-color' },
          to: { source: 'global', tokenId: 'primary' },
          angle: 900,
        },
      },
    };
    const css = compileGlobalCss(invalid);
    expect(css).not.toContain('--sb-page-bg');
    expect(css).not.toMatch(/body \{[\s\S]*background-image:/);
  });

  it('compileBlockCss: emite selector exactamente .sb-<id>', () => {
    const styles: StyleProps = {
      color: { source: 'global', tokenId: 'primary' },
    };
    const css = compileBlockCss(
      'my-block_1',
      styles,
      baseSettings.layout.breakpoints,
      baseSettings,
    );
    expect(css).toContain('.sb-my-block_1 {');
    expect(css).toContain('color: var(--sb-c-primary);');
  });

  it('compileBlockCss (regresión C6): token global resuelve color sin perderse en silencio', () => {
    const styles: StyleProps = {
      color: { source: 'global', tokenId: 'primary' },
    };
    const css = compileBlockCss('hero_1', styles, baseSettings.layout.breakpoints, baseSettings);
    expect(css).toContain('color: var(--sb-c-primary);');
  });

  it('compileBlockCss: sin 4to argumento settings no compila en TS', () => {
    const styles: StyleProps = { borderRadius: '4px' };
    // @ts-expect-error compileBlockCss requires 4 arguments (settings is mandatory)
    compileBlockCss('b1', styles, baseSettings.layout.breakpoints);
  });

  it('compileBlockCss: sin reglas vacías ni media queries sin overrides reales', () => {
    const emptyStyles: StyleProps = {};
    const css = compileBlockCss('b1', emptyStyles, baseSettings.layout.breakpoints, baseSettings);
    expect(css).toBe('');
  });

  it('compileBlockCss: omite declaraciones si el token global es desconocido (null)', () => {
    const styles: StyleProps = {
      color: { source: 'global', tokenId: 'missing_color' },
    };
    const css = compileBlockCss('b1', styles, baseSettings.layout.breakpoints, baseSettings);
    expect(css).toBe('');
  });

  it('compileBlockCss: media queries generadas solo si hay overrides en tablet o mobile', () => {
    const styles: StyleProps = {
      typography: {
        font: { source: 'global', tokenId: 'heading' },
        size: { desktop: '2rem', tablet: '1.5rem', mobile: '1rem' },
        weight: 600,
        lineHeight: '1.2',
        letterSpacing: '0',
      },
    };
    const css = compileBlockCss(
      'hero_title',
      styles,
      baseSettings.layout.breakpoints,
      baseSettings,
    );
    expect(css).toContain('.sb-hero_title {');
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('@media (max-width: 480px)');
  });

  it('compileBlockCss: rechaza id malicioso con InvalidIdentifierError (evita CSS injection)', () => {
    const maliciousId = 'x}body{color:red}';
    expect(() => {
      compileBlockCss(
        maliciousId,
        { borderRadius: '4px' },
        baseSettings.layout.breakpoints,
        baseSettings,
      );
    }).toThrow(InvalidIdentifierError);
  });

  // B.3 Tests de defensa en profundidad
  it('resolveColor con color custom malicioso devuelve null', () => {
    const maliciousColor = 'rgb(0,0,0); } body{color:red} /*';
    expect(resolveColor({ source: 'custom', value: maliciousColor }, baseSettings)).toBeNull();
  });

  it('compileBlockCss con color custom malicioso omite la declaración y devuelve string vacío', () => {
    const maliciousColor = 'rgb(0,0,0); } body{color:red} /*';
    const css = compileBlockCss(
      'b1',
      { color: { source: 'custom', value: maliciousColor } },
      baseSettings.layout.breakpoints,
      baseSettings,
    );
    expect(css).toBe('');
  });

  it('compileGlobalCss con color custom malicioso no contiene body{ ni emite la variable', () => {
    const badSettings: GlobalSettings = {
      ...baseSettings,
      colors: [
        {
          id: 'primary',
          name: 'Primary',
          value: 'rgb(0,0,0); } body{color:red}' as unknown as string,
        },
      ],
    };
    const css = compileGlobalCss(badSettings);
    expect(css).not.toContain('body{');
    expect(css.startsWith(':root {\n')).toBe(true);
    expect(css.endsWith('\n}')).toBe(true);
    expect(css).not.toContain('--sb-c-primary');
  });

  it('compileGlobalCss con id de color malicioso omite la variable', () => {
    const badSettings: GlobalSettings = {
      ...baseSettings,
      colors: [{ id: 'x} body{' as unknown as string, name: 'Bad', value: '#ff5500' }],
    };
    const css = compileGlobalCss(badSettings);
    expect(css).not.toContain('body{');
    expect(css).not.toContain('--sb-c-');
  });

  it('compileGlobalCss con borderRadius o sectionGap inválidos omite las variables', () => {
    const badSettings: GlobalSettings = {
      ...baseSettings,
      borderRadius: '4px; } body{color:red}' as unknown as string,
      layout: {
        ...baseSettings.layout,
        sectionGap: 'calc(1px)' as unknown as string,
      },
    };
    const css = compileGlobalCss(badSettings);
    expect(css).not.toContain('body{');
    expect(css).not.toContain('--sb-border-radius');
    expect(css).not.toContain('--sb-section-gap');
  });

  it('baseSettings produce variables estándar completas (control positivo)', () => {
    const css = compileGlobalCss(baseSettings);
    expect(css).toContain('--sb-c-primary: #ff5500;');
    expect(css).toContain('--sb-f-heading: "Inter", sans-serif;');
    expect(css).toContain('--sb-border-radius: 8px;');
    expect(css).toContain('--sb-container-width: 1200px;');
    expect(css).toContain('--sb-section-gap: 4rem;');
  });

  it('compileBlockCss: emite overrides responsive en @media', () => {
    const css = compileBlockCss(
      'responsive_1',
      { color: { source: 'custom', value: '#111111' } },
      baseSettings.layout.breakpoints,
      baseSettings,
      {
        tablet: {
          backgroundColor: { source: 'custom', value: '#f8fafc' },
          padding: { top: '1rem', right: '1rem', bottom: '1rem', left: '1rem' },
        },
        mobile: { color: { source: 'custom', value: '#334155' } },
      },
    );

    expect(css).toContain('.sb-responsive_1');
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('background-color: #f8fafc;');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('color: #334155;');
  });

  it('compileGlobalCss: emite variables y reglas de tipografía global', () => {
    const settings = {
      ...baseSettings,
      typographyPresets: {
        ...baseSettings.typographyPresets,
        h1: {
          ...baseSettings.typographyPresets.body,
          size: { desktop: '2.5rem', tablet: '2rem', mobile: '1.75rem' },
        },
        button: baseSettings.typographyPresets.body,
      },
    };
    const css = compileGlobalCss(settings);

    expect(css).toContain('--sb-type-h1-size: 2.5rem;');
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('--sb-type-h1-size: 2rem;');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('--sb-type-h1-size: 1.75rem;');
    expect(css).toContain('h1 {');
    expect(css).toContain('--sb-type-button-size');
  });

  it('módulo compartido cssValues: tabla de aceptación y rechazo de colores', async () => {
    const { isSafeColorValue } = await import('../security/cssValues');
    // Aceptados
    expect(isSafeColorValue('#ff5500')).toBe(true);
    expect(isSafeColorValue('#fff')).toBe(true);
    expect(isSafeColorValue('rgb(0, 0, 0)')).toBe(true);
    expect(isSafeColorValue('rgba(0,0,0,0.5)')).toBe(true);
    expect(isSafeColorValue('hsl(120, 100%, 50%)')).toBe(true);
    expect(isSafeColorValue('var(--sb-c-primary)')).toBe(true);

    // Rechazados
    expect(isSafeColorValue('rgb(999, 0, 0)')).toBe(false);
    expect(isSafeColorValue('hsl(120, 100%, 150%)')).toBe(false);
    expect(isSafeColorValue('rgba(0, 0, 0, 2)')).toBe(false);
    expect(isSafeColorValue('rgb(0,0,0); } body{color:red} /*')).toBe(false);
    expect(isSafeColorValue('url(x)')).toBe(false);
    expect(isSafeColorValue('@import "x"')).toBe(false);
  });

  it('compileVisibilityCss uses the configured breakpoints', () => {
    const css = compileVisibilityCss(baseSettings);
    expect(css).toContain('@media (max-width: 768px)');
    expect(css).toContain('.sb-hide-tablet');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('.sb-hide-mobile');
  });

  it('compiles hover styles inside a hover-capable media query after responsive rules', () => {
    const css = compileBlockCss(
      'block_1',
      {
        backgroundColor: { source: 'custom', value: '#ffffff' },
        padding: { top: '1rem', right: '1rem', bottom: '1rem', left: '1rem' },
        hover: {
          color: { source: 'global', tokenId: 'primary' },
          backgroundColor: { source: 'custom', value: '#111111' },
          gradient: {
            from: { source: 'global', tokenId: 'primary' },
            to: { source: 'global', tokenId: 'secondary' },
            angle: 45,
          },
          borderRadius: '8px',
          border: {
            width: '2px',
            style: 'solid',
            color: { source: 'global', tokenId: 'primary' },
          },
          shadow: 'none',
          opacity: 0.8,
        },
      },
      { tablet: 768, mobile: 480 },
      baseSettings,
    );

    expect(css).toContain('@media (hover: hover)');
    expect(css).toContain('.sb-block_1:hover');
    expect(css).toContain('color: var(--sb-c-primary);');
    expect(css).toContain('background-color: #111111;');
    expect(css).toContain(
      'background: linear-gradient(45deg, var(--sb-c-primary), var(--sb-c-secondary));',
    );
    expect(css).toContain('border-radius: 8px;');
    expect(css).toContain('border: 2px solid var(--sb-c-primary);');
    expect(css).toContain('box-shadow: none;');
    expect(css).toContain('opacity: 0.8;');
    expect(css.indexOf('@media (hover: hover)')).toBeGreaterThan(
      css.indexOf('@media (max-width: 480px)'),
    );
  });

  it('compiles responsive hover overrides after desktop hover with combined media queries', () => {
    const css = compileBlockCss(
      'block_2',
      { hover: { opacity: 0.9 } },
      { tablet: 768, mobile: 480 },
      baseSettings,
      {
        tablet: {
          hover: {
            opacity: 0.7,
            color: { source: 'global', tokenId: 'primary' },
          },
        },
        mobile: { hover: { opacity: 0.5 } },
      },
    );

    const desktopIndex = css.indexOf('@media (hover: hover)');
    const tabletIndex = css.indexOf('@media (hover: hover) and (max-width: 768px)');
    const mobileIndex = css.indexOf('@media (hover: hover) and (max-width: 480px)');
    expect(desktopIndex).toBeGreaterThanOrEqual(0);
    expect(tabletIndex).toBeGreaterThan(desktopIndex);
    expect(mobileIndex).toBeGreaterThan(tabletIndex);
    expect(css).toContain('opacity: 0.9;');
    expect(css).toContain('opacity: 0.7;');
    expect(css).toContain('color: var(--sb-c-primary);');
    expect(css).toContain('opacity: 0.5;');
    expect(css).not.toMatch(/@media \(max-width: 768px\) \{\n\s{2}\.sb-block_2 \{/);
  });

  it('compiles configurable transitions for base and responsive styles', () => {
    const css = compileBlockCss(
      'block_transition',
      { transition: { duration: 300, easing: 'ease-out', delay: 50 } },
      { tablet: 768, mobile: 480 },
      baseSettings,
      { mobile: { transition: { duration: 0, easing: 'linear' } } },
    );

    expect(css).toContain(
      'transition-property: color, background-color, border-color, border-radius, box-shadow, opacity;',
    );
    expect(css).toContain('transition-duration: 300ms;');
    expect(css).toContain('transition-timing-function: ease-out;');
    expect(css).toContain('transition-delay: 50ms;');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('transition: none;');
  });

  it('ignores out-of-range or unknown transition values defensively', () => {
    const css = compileBlockCss(
      'block_transition_invalid',
      {
        transition: {
          duration: 9000,
          easing: 'ease' as const,
        },
      },
      { tablet: 768, mobile: 480 },
      baseSettings,
    );
    expect(css).not.toContain('transition');
  });

  it('appends validated custom CSS as a scoped rule after styles and hover', () => {
    const css = compileBlockCss(
      'block_custom',
      {
        color: { source: 'global', tokenId: 'primary' },
        hover: { opacity: 0.9 },
      },
      { tablet: 768, mobile: 480 },
      baseSettings,
      undefined,
      '  COLOR: var(--sb-c-secondary);\nletter-spacing: -0.02em; opacity: .8;',
    );
    expect(css).toContain('.sb-block_custom {\n  color: var(--sb-c-primary);\n}');
    expect(css).toContain(
      '.sb-block_custom {\n  color: var(--sb-c-secondary);\n  letter-spacing: -0.02em;\n  opacity: .8;\n}',
    );
    expect(css.lastIndexOf('.sb-block_custom {')).toBeGreaterThan(
      css.indexOf('@media (hover: hover)'),
    );
  });

  it('emits only custom CSS when a block has no other styles', () => {
    const css = compileBlockCss(
      'block_custom_only',
      {},
      { tablet: 768, mobile: 480 },
      baseSettings,
      undefined,
      'padding-top: 1rem; text-align: center;',
    );
    expect(css).toBe('.sb-block_custom_only {\n  padding-top: 1rem;\n  text-align: center;\n}');
  });

  it('omits invalid custom CSS defensively in the compiler', () => {
    const css = compileBlockCss(
      'block_custom_invalid',
      { opacity: 0.5 },
      { tablet: 768, mobile: 480 },
      baseSettings,
      undefined,
      'position: fixed; color: #fff;',
    );
    expect(css).toBe('.sb-block_custom_invalid {\n  opacity: 0.5;\n}');
    const empty = compileBlockCss(
      'block_custom_invalid_only',
      {},
      { tablet: 768, mobile: 480 },
      baseSettings,
      undefined,
      'color: #fff; } body { color: blue;',
    );
    expect(empty).toBe('');
  });

  it('emits global button variables, preserves referenced tokens and defends invalid values', () => {
    const css = compileGlobalCss(
      {
        ...baseSettings,
        buttons: {
          color: { source: 'custom', value: '#ffffff' },
          backgroundColor: { source: 'global', tokenId: 'secondary' },
          borderRadius: '12px',
          paddingY: '0.625rem',
          paddingX: '1.25rem',
        },
      },
      { usedColorIds: new Set(['primary']), usedFontIds: new Set(['heading']) },
    );
    expect(css).toContain('--sb-button-color: #ffffff;');
    expect(css).toContain('--sb-button-bg: var(--sb-c-secondary);');
    expect(css).toContain('--sb-c-secondary: rgb(0, 100, 200);');
    expect(css).toContain('--sb-button-radius: 12px;');
    expect(css).toContain('--sb-button-padding-y: 0.625rem;');
    expect(css).toContain('--sb-button-padding-x: 1.25rem;');

    const invalid = compileGlobalCss({
      ...baseSettings,
      buttons: {
        borderRadius: '-4px',
        paddingY: 'calc(1rem + 1px)',
        backgroundColor: { source: 'global', tokenId: 'missing' },
      },
    });
    expect(invalid).not.toContain('--sb-button-radius');
    expect(invalid).not.toContain('--sb-button-padding-y');
    expect(invalid).not.toContain('--sb-button-bg');
  });

  it('compileGlobalCss: scopeSelector aísla variables, body y headings al canvas', () => {
    const settings = {
      ...baseSettings,
      typographyPresets: {
        ...baseSettings.typographyPresets,
        h1: baseSettings.typographyPresets.heading,
      },
      background: { color: { source: 'global' as const, tokenId: 'primary' } },
    };
    const scoped = compileGlobalCss(settings, { scopeSelector: '.canvas-container' });
    expect(scoped.startsWith('.canvas-container {\n')).toBe(true);
    expect(scoped).toContain('--sb-c-primary: #ff5500;');
    expect(scoped).toContain('.canvas-container h1 {');
    expect(scoped).toContain('background-color: var(--sb-page-bg-color);');
    expect(scoped).not.toContain(':root {');
    expect(scoped).not.toContain('\nbody {');
    expect(scoped).not.toContain('\nh1 {');

    // Unsafe/non-simple selectors are ignored (fall back to :root).
    const unsafe = compileGlobalCss(settings, { scopeSelector: 'body, html' });
    expect(unsafe.startsWith(':root {\n')).toBe(true);
  });
});

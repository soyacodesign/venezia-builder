// core/validators/validatePage.test.ts
import { describe, it, expect, expectTypeOf } from 'vitest';
import { validatePage, PageValidationError, type ValidationCode } from './validatePage';
import { createDefaultPage } from '../page/defaultPage';
import { blockRegistry } from '../blocks/registry';
import type { ValidatedPage } from '../types/page';
import type { GlobalSettings } from '../types/global';
import type { SpacingValue, BorderStyle, FontWeight } from '../types/styles';

describe('core/validators/validatePage', () => {
  const validSettings: GlobalSettings = {
    colors: [
      { id: 'primary', name: 'Primary', value: '#ff5500' },
      { id: 'secondary', name: 'Secondary', value: 'rgb(0, 0, 0)' },
    ],
    fonts: [
      { id: 'heading', name: 'Heading', family: 'Inter', fallback: 'sans-serif', weights: [700] },
      { id: 'body', name: 'Body', family: 'Roboto', fallback: 'sans-serif', weights: [400] },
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
        font: { source: 'global', tokenId: 'body' },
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

  it('validatePage produce ValidatedPage para un defaultPage válido', () => {
    const page = createDefaultPage(validSettings);
    const validated = validatePage(page);
    expect(validated).toBeDefined();
    expectTypeOf(validated).toMatchTypeOf<ValidatedPage>();

    // Type branding test: un SavedPage sin pasar por validatePage no es ValidatedPage
    // @ts-expect-error ValidatedPage cannot be assigned directly from SavedPage
    const _invalidCast: ValidatedPage = page;
  });

  it('validatePage no muta la entrada (profundo con Object.freeze)', () => {
    const page = createDefaultPage(validSettings);
    Object.freeze(page);
    Object.freeze(page.globalSettings);
    Object.freeze(page.globalSettings.colors);
    Object.freeze(page.globalSettings.fonts);
    Object.freeze(page.globalSettings.typographyPresets);
    Object.freeze(page.globalSettings.typographyPresets.heading);
    Object.freeze(page.globalSettings.typographyPresets.body);
    Object.freeze(page.globalSettings.typographyPresets.accent);
    Object.freeze(page.globalSettings.layout);
    Object.freeze(page.globalSettings.layout.breakpoints);
    Object.freeze(page.blocks);
    Object.freeze(page.seo);
    Object.freeze(page.seo.og);
    Object.freeze(page.seo.jsonLd);

    expect(() => validatePage(page)).not.toThrow();
  });

  it('rechaza block.type fuera de BLOCK_TYPES', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'block_1',
      type: 'unknown_widget',
      content: {},
    });

    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'unknown_block_type')).toBe(true);
    }
  });

  it('valida los widgets v3 añadidos con sus defaults', () => {
    const page = createDefaultPage(validSettings);
    const hero = blockRegistry.hero;
    expect(hero).toBeDefined();
    page.blocks.push({
      id: 'hero_1',
      type: 'hero',
      content: structuredClone(hero!.defaults),
    });

    for (const type of [
      'icon_box',
      'carousel',
      'cta',
      'stats',
      'team',
      'icon_list',
      'image_box',
      'icon',
      'social_icons',
      'tabs',
      'toggle',
      'alert',
      'progress',
      'star_rating',
      'video',
      'audio',
      'map',
    ] as const) {
      const schema = blockRegistry[type];
      expect(schema, `${type} must be registered`).toBeDefined();
      page.blocks.push({
        id: `${type}_1`,
        type,
        content: structuredClone(schema!.defaults),
      });
    }

    expect(() => validatePage(page)).not.toThrow();
  });

  it('URL borde: rechaza schemes no permitidos y https sin host; acepta validos', () => {
    const badUrls = [
      'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      'http://insecure.com',
      'https://',
    ];

    for (const badUrl of badUrls) {
      const page = createDefaultPage(validSettings);
      page.blocks.push({
        id: 'hero_1',
        type: 'hero',
        content: { headingLevel: 1, ctaUrl: badUrl },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (error) {
        expect(
          (error as PageValidationError).issues.some((issue) => issue.code === 'invalid_scheme'),
        ).toBe(true);
      }
    }

    for (const validUrl of [
      'https://example.com/path?q=1#x',
      'mailto:test@example.com',
      'tel:+123456789',
      '#anchor-section',
    ]) {
      const validPage = createDefaultPage(validSettings);
      validPage.blocks.push({
        id: 'hero_2',
        type: 'hero',
        content: { headingLevel: 1, ctaUrl: validUrl },
      });
      expect(() => validatePage(validPage)).not.toThrow();
    }
  });

  it('ImageValue: exige src https, dimensiones positivas y alt no vacio', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'gallery_1',
      type: 'gallery',
      content: {
        badImage: {
          src: 'http://insecure.com/pic.jpg',
          alt: '',
          width: -10,
          height: 0,
        },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('ImageValue caso positivo: acepta objeto completo valido', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'gallery_valid',
      type: 'gallery',
      content: {
        headingLevel: 1,
        images: [
          {
            id: 'banner',
            src: 'https://cdn.example.com/hero.jpg',
            alt: 'Gym Banner',
            width: 1200,
            height: 600,
          },
        ],
      },
    });
    expect(() => validatePage(page)).not.toThrow();
  });

  it('customClass: acepta tokens seguros y rechaza CSS raw / selectores', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'feat_1',
      type: 'features',
      content: { headingLevel: 1 },
      advanced: { customClass: 'valid-class _another-one col-12' },
    });
    expect(() => validatePage(page)).not.toThrow();

    page.blocks[0]!.advanced!.customClass = 'bad;color:red;';
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  // 3.1 Pruebas atómicas separadas de I9
  it('I9 categorias: opacidad fuera de 0..1 es rechazada con out_of_range', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_opacity',
      type: 'hero',
      content: {},
      styles: { opacity: 1.5 },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'out_of_range')).toBe(true);
    }
  });

  it('I9 categorias: gradient angle fuera de 0..360 es rechazado con out_of_range', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_angle',
      type: 'hero',
      content: {},
      styles: {
        gradient: {
          from: { source: 'global', tokenId: 'primary' },
          to: { source: 'global', tokenId: 'secondary' },
          angle: 400,
        },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'out_of_range')).toBe(true);
    }
  });

  it('I9 categorias: border.style fuera de union es rechazado con unknown_property', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_border',
      type: 'hero',
      content: {},
      styles: {
        border: {
          width: '2px',
          style: 'wavy' as unknown as BorderStyle,
          color: { source: 'global', tokenId: 'primary' },
        },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'unknown_property')).toBe(true);
    }
  });

  it('I9 categorias: typography.weight fuera de union es rechazado con unknown_property', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_weight',
      type: 'hero',
      content: {},
      styles: {
        typography: {
          font: { source: 'global', tokenId: 'heading' },
          size: { desktop: '1rem' },
          weight: 450 as unknown as FontWeight,
          lineHeight: '1.5',
          letterSpacing: '0',
        },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'unknown_property')).toBe(true);
    }
  });

  // 3.2 Casos obligatorios del plan
  it('I9: line-height acepta normal, 1.5, 24px y rechaza calc() y 1.5px;', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_lh',
      type: 'hero',
      content: {},
      styles: {
        typography: {
          font: { source: 'global', tokenId: 'heading' },
          size: { desktop: '1rem' },
          weight: 400,
          lineHeight: '1.5',
          letterSpacing: '0',
        },
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    page.blocks[0]!.styles!.typography!.lineHeight = '24px';
    expect(() => validatePage(page)).not.toThrow();

    page.blocks[0]!.styles!.typography!.lineHeight = 'normal';
    expect(() => validatePage(page)).not.toThrow();

    page.blocks[0]!.styles!.typography!.lineHeight = 'calc(1.5 + 0.2)';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.typography!.lineHeight = '1.5px;';
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('I9: longitudes aceptan -0.5rem, .5rem, 1.5em, 100%, 0 y rechazan calc(), url(), 1e3px', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_len',
      type: 'hero',
      content: {},
      styles: {
        borderRadius: '0',
        padding: { top: '-0.5rem', right: '.5rem', bottom: '1.5em', left: '100%' },
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    page.blocks[0]!.styles!.borderRadius = 'calc(10px + 2px)';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.borderRadius = 'url(evil.jpg)';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.borderRadius = '1e3px';
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('I9: @import en color rechaza con invalid_color; clamp/min/max rechazados', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_color_fn',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: '@import "evil.css"' },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.color = { source: 'custom', value: 'clamp(10px, 20px, 30px)' };
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.borderRadius = 'min(10px, 20px)';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.styles!.borderRadius = 'max(10px, 20px)';
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('I9: id/anchorId con formato inseguro rechaza con invalid_identifier', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'a b',
      type: 'hero',
      content: {},
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.id = 'a;b';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.id = '1x';
    expect(() => validatePage(page)).toThrow(PageValidationError);

    page.blocks[0]!.id = 'valid_id';
    page.blocks[0]!.advanced = { anchorId: 'bad anchor' };
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('content con vbscript:, ftp:, file: rechaza con invalid_scheme', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_schemes',
      type: 'hero',
      content: {
        s1: 'vbscript:msgbox(1)',
        s2: 'ftp://files.example.com/doc.pdf',
        s3: 'file:///C:/secrets.txt',
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
  });

  it('I9: margin acepta auto; padding RECHAZA auto', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'margin_block',
      type: 'hero',
      content: {},
      styles: {
        margin: { top: 'auto', right: '1rem', bottom: '0', left: 'auto' },
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    const badPaddingPage = createDefaultPage(validSettings);
    badPaddingPage.blocks.push({
      id: 'padding_block',
      type: 'hero',
      content: {},
      styles: {
        padding: {
          top: 'auto',
          right: '1rem',
          bottom: '0',
          left: '1rem',
        } as unknown as SpacingValue,
      },
    });
    expect(() => validatePage(badPaddingPage)).toThrow(PageValidationError);
  });

  it('Integridad referencial: tokenId inexistente lanza error unknown_global_token', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'ref_block',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'global', tokenId: 'non_existent_color_id' },
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.some((i) => i.code === 'unknown_global_token')).toBe(true);
    }
  });

  // C.1 Helper que elimina el patrón de catch condicional
  function expectIssue(page: unknown, code: ValidationCode): void {
    let caught: unknown;
    try {
      validatePage(page);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(PageValidationError);
    const issues = (caught as PageValidationError).issues.map((issue) => issue.code);
    expect(issues).toContain(code);
  }

  // C.2 Casos atómicos con código asertado
  it('C1: fallback con inyección CSS rechaza con invalid_font_family', () => {
    const page = createDefaultPage({
      ...validSettings,
      fonts: [
        {
          id: 'heading',
          name: 'Heading',
          family: 'Inter',
          fallback: 'sans-serif; } body{color:red}',
          weights: [700],
        },
      ],
    });
    expectIssue(page, 'invalid_font_family');
  });

  it('C1b: family con inyección CSS rechaza con invalid_font_family', () => {
    const page = createDefaultPage({
      ...validSettings,
      fonts: [
        {
          id: 'heading',
          name: 'Heading',
          family: 'x} body{background:red}',
          fallback: 'sans-serif',
          weights: [700],
        },
      ],
    });
    expectIssue(page, 'invalid_font_family');
  });

  it('C2: color custom con inyección CSS rechaza con invalid_color', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: 'rgb(0,0,0); } body{color:red} /*' },
      },
    });
    expectIssue(page, 'invalid_color');
  });

  it('C2b-1: color custom rgb fuera de rango rechaza con invalid_color', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: 'rgb(999, 0, 0)' },
      },
    });
    expectIssue(page, 'invalid_color');
  });

  it('C2b-2: color custom hsl fuera de rango rechaza con invalid_color', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: 'hsl(120, 100%, 150%)' },
      },
    });
    expectIssue(page, 'invalid_color');
  });

  it('C2b-3: color custom rgba fuera de rango rechaza con invalid_color', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: 'rgba(0, 0, 0, 2)' },
      },
    });
    expectIssue(page, 'invalid_color');
  });

  it('C3: typography.font custom con url rechaza con invalid_font_family', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: {},
      styles: {
        typography: {
          font: { source: 'custom', value: 'Arial, url("https://evil.example/x")' },
          size: { desktop: '1rem' },
          weight: 400,
          lineHeight: '1.5',
          letterSpacing: '0',
        },
      },
    });
    expectIssue(page, 'invalid_font_family');
  });

  it('C4-1: content.link con javascript: rechaza con invalid_scheme', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: { link: 'javascript:alert(1)' },
    });
    expectIssue(page, 'invalid_scheme');
  });

  it('C4-2: content.anything con protocol-relative // rechaza con invalid_scheme', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: { anything: '//evil.example/x' },
    });
    expectIssue(page, 'invalid_scheme');
  });

  it('C4-3: content.x con tab y javascript: rechaza con invalid_scheme', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: { x: '\tjavascript:alert(1)' },
    });
    expectIssue(page, 'invalid_scheme');
  });

  it('C4b: objeto con src sin width/height rechaza con invalid_image', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: { partialImg: { src: 'https://example.com/test.jpg' } },
    });
    expectIssue(page, 'invalid_image');
  });

  it('C5: jsonLd con </script> rechaza con invalid_json_ld', () => {
    const page = createDefaultPage(validSettings);
    page.seo.jsonLd.push({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: '</script><script>alert(1)</script>',
          acceptedAnswer: { '@type': 'Answer', text: 'Safe answer' },
        },
      ],
    });
    expectIssue(page, 'invalid_json_ld');
  });

  it('H1: mailto con comillas y handler inline rechaza con invalid_scheme', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b1',
      type: 'hero',
      content: { contact: 'mailto:x" onmouseover="alert(1)' },
    });
    expectIssue(page, 'invalid_scheme');
  });

  it('H2: seo.og.image con javascript: rechaza con invalid_image', () => {
    const page = createDefaultPage(validSettings);
    page.seo.og.image = 'javascript:alert(1)';
    expectIssue(page, 'invalid_image');
  });

  it('M4: bloques con id duplicado rechaza con duplicate_block_id', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push(
      { id: 'dup', type: 'hero', content: {} },
      { id: 'dup', type: 'features', content: {} },
    );
    expectIssue(page, 'duplicate_block_id');
  });

  // 3.4 Guardarraíles de falsos positivos
  it('Guardarraíles: texto normal con dos puntos o sin URL es aceptado', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'safe_text',
      type: 'hero',
      content: {
        subtitle: 'Horario: 08:00 a 20:00',
      },
    });
    expect(() => validatePage(page)).not.toThrow();
  });

  it('Guardarraíles: JSON-LD FAQPage y ExerciseGym válidos son aceptados', () => {
    const page = createDefaultPage(validSettings);
    page.seo.jsonLd.push({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What are the opening hours?',
          acceptedAnswer: { '@type': 'Answer', text: 'We are open from 8am to 8pm.' },
        },
      ],
    });
    page.seo.jsonLd.push({
      '@type': 'ExerciseGym',
      name: 'Venezia Gym',
      address: '123 Fitness St',
      telephone: '+1234567890',
      openingHoursSpecification: [
        {
          dayOfWeek: ['Monday', 'Tuesday'],
          opens: '08:00',
          closes: '20:00',
        },
      ],
    });
    expect(() => validatePage(page)).not.toThrow();
  });

  it('Guardarraíles: colores válidos rgb, hsl, hex y var() son aceptados', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'safe_colors',
      type: 'hero',
      content: {},
      styles: {
        color: { source: 'custom', value: 'rgb(0, 0, 0)' },
        backgroundColor: { source: 'custom', value: 'hsl(120, 100%, 50%)' },
        border: {
          width: '1px',
          style: 'solid',
          color: { source: 'custom', value: '#ff5500' },
        },
        gradient: {
          from: { source: 'custom', value: 'var(--sb-c-primary)' },
          to: { source: 'custom', value: '#000000' },
          angle: 90,
        },
      },
    });
    expect(() => validatePage(page)).not.toThrow();
  });

  it('Guardarraíles: URLs válidas https, mailto, tel y anchors son aceptadas', () => {
    for (const validUrl of [
      'https://example.com/path?q=1#x',
      'mailto:info@gym.com',
      'tel:+584121234567',
      '#seccion-contacto',
    ]) {
      const page = createDefaultPage(validSettings);
      page.blocks.push({
        id: 'safe_urls',
        type: 'hero',
        content: { headingLevel: 1, ctaUrl: validUrl },
      });
      expect(() => validatePage(page)).not.toThrow();
    }
  });

  it('Mensaje de error no contiene el valor malicioso de entrada y asserta lanzamiento', () => {
    const maliciousPayload = 'javascript:executeMaliciousCode()';
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'p1',
      type: 'hero',
      content: { headingLevel: 1, ctaUrl: maliciousPayload },
    });

    expect(() => validatePage(page)).toThrow(PageValidationError);

    try {
      validatePage(page);
    } catch (e) {
      const err = e as PageValidationError;
      expect(err.issues.length).toBeGreaterThan(0);
      for (const issue of err.issues) {
        expect(issue.message).not.toContain(maliciousPayload);
      }
    }
  });

  it('RichText: acepta árbol válido de párrafos, headings, listas y links', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'rt1',
      type: 'faq',
      content: {
        headingLevel: 1,
        items: [
          {
            id: 'faq-rt1',
            question: 'Terms?',
            answer: {
              type: 'paragraph',
              children: [
                { text: 'Hello ', bold: true },
                {
                  type: 'link',
                  href: 'https://example.com/terms',
                  children: [{ text: 'Terms', italic: true }],
                },
              ],
            },
          },
        ],
      },
    });
    expect(() => validatePage(page)).not.toThrow();
  });

  it('RichText: rechaza nodo con tipo desconocido', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'rt2',
      type: 'faq',
      content: {
        items: [
          {
            id: 'faq-rt2',
            question: 'Unsafe?',
            answer: {
              type: 'paragraph',
              children: [{ type: 'raw_html', html: '<script>' }],
            },
          },
        ],
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const issues = (e as PageValidationError).issues;
      expect(issues.some((i) => i.code === 'invalid_richtext')).toBe(true);
    }
  });

  it('RichText: rechaza link con href malicioso o de esquema no permitido', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'rt3',
      type: 'faq',
      content: {
        items: [
          {
            id: 'faq-rt3',
            question: 'Click?',
            answer: {
              type: 'paragraph',
              children: [
                {
                  type: 'link',
                  href: 'javascript:alert(1)',
                  children: [{ text: 'Click' }],
                },
              ],
            },
          },
        ],
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const issues = (e as PageValidationError).issues;
      expect(issues.some((i) => i.code === 'invalid_richtext')).toBe(true);
    }
  });

  it('RichText: rechaza span con HTML markup sin escapar (< o >)', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'rt4',
      type: 'faq',
      content: {
        items: [
          {
            id: 'faq-rt4',
            question: 'Markup?',
            answer: {
              type: 'paragraph',
              children: [{ text: 'Dangerous <img src="x"> markup' }],
            },
          },
        ],
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const issues = (e as PageValidationError).issues;
      expect(issues.some((i) => i.code === 'invalid_richtext')).toBe(true);
    }
  });

  it('customClass: rechaza prefijo reservado sb- en tokens de usuario', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'h1',
      type: 'hero',
      content: { title: 'Test' },
      advanced: {
        customClass: 'my-class sb-fake-token',
      },
    });
    expect(() => validatePage(page)).toThrow(PageValidationError);
    try {
      validatePage(page);
    } catch (e) {
      const issues = (e as PageValidationError).issues;
      expect(issues.some((i) => i.code === 'invalid_custom_class')).toBe(true);
    }
  });

  it('headingLevel: acepta 1..6 y rechaza strings, floats o fuera de rango', () => {
    const validPage = createDefaultPage(validSettings);
    validPage.blocks.push({
      id: 'h1',
      type: 'hero',
      content: { title: 'Valid Title', headingLevel: 1 },
    });
    expect(() => validatePage(validPage)).not.toThrow();

    const badLevels = ['2', 0, 7, 2.5, null, {}];
    for (const bad of badLevels) {
      const page = createDefaultPage(validSettings);
      page.blocks.push({
        id: 'h1',
        type: 'hero',
        content: { title: 'Test', headingLevel: bad as unknown as number },
      });
      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (e) {
        const issues = (e as PageValidationError).issues;
        expect(issues.some((i) => i.code === 'invalid_heading_level')).toBe(true);
      }
    }
  });

  it('heading link: acepta URLs seguras y rechaza esquemas inseguros', () => {
    const valid = createDefaultPage(validSettings);
    valid.blocks.push(
      { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
      {
        id: 'h_link',
        type: 'heading',
        content: { headingLevel: 2, text: 'Go', link: 'https://example.com/go' },
      },
    );
    expect(() => validatePage(valid)).not.toThrow();

    const unsafe = createDefaultPage(validSettings);
    unsafe.blocks.push(
      { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
      {
        id: 'h_link',
        type: 'heading',
        content: { headingLevel: 2, text: 'Go', link: 'javascript:alert(1)' },
      },
    );
    expect(() => validatePage(unsafe)).toThrow(PageValidationError);
  });

  it('container responsive: acepta overrides válidos y rechaza claves o valores inválidos', () => {
    const valid = createDefaultPage(validSettings);
    valid.blocks.push(
      { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
      {
        id: 'row_responsive',
        type: 'container',
        content: {
          direction: 'row',
          responsive: {
            tablet: { width: '80%', direction: 'column' },
            mobile: { wrap: 'wrap', gapRow: '12px' },
          },
        },
      },
    );
    expect(() => validatePage(valid)).not.toThrow();

    const invalidContents: Array<Record<string, unknown>> = [
      { responsive: { tablet: { bogus: true } } },
      { responsive: { mobile: { width: 'calc(100% - 1px)' } } },
      { responsive: { tablet: { direction: 'sideways' } } },
    ];
    for (const content of invalidContents) {
      const page = createDefaultPage(validSettings);
      page.blocks.push(
        { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
        { id: 'row_responsive', type: 'container', content },
      );
      expect(() => validatePage(page)).toThrow(PageValidationError);
    }
  });

  describe('schemaVersion validation (I8-25)', () => {
    it('acepta schemaVersion: 1', () => {
      const page = createDefaultPage(validSettings);
      expect(page.schemaVersion).toBe(1);
      const validated = validatePage(page);
      expect(validated.schemaVersion).toBe(1);
    });

    it('rechaza schemaVersion ausente', () => {
      const raw = createDefaultPage(validSettings) as unknown as Record<string, unknown>;
      delete raw['schemaVersion'];
      expect(() => validatePage(raw)).toThrow(PageValidationError);
      try {
        validatePage(raw);
      } catch (e) {
        const issues = (e as PageValidationError).issues;
        expect(issues.some((i) => i.code === 'unsupported_schema_version')).toBe(true);
      }
    });

    it('rechaza schemaVersion distinta de 1 (ej: 2)', () => {
      const raw = { ...createDefaultPage(validSettings), schemaVersion: 2 };
      expect(() => validatePage(raw)).toThrow(PageValidationError);
      try {
        validatePage(raw);
      } catch (e) {
        const issues = (e as PageValidationError).issues;
        expect(issues.some((i) => i.code === 'unsupported_schema_version')).toBe(true);
      }
    });

    it('rechaza schemaVersion como string (ej: "1")', () => {
      const raw = { ...createDefaultPage(validSettings), schemaVersion: '1' };
      expect(() => validatePage(raw)).toThrow(PageValidationError);
      try {
        validatePage(raw);
      } catch (e) {
        const issues = (e as PageValidationError).issues;
        expect(issues.some((i) => i.code === 'unsupported_schema_version')).toBe(true);
      }
    });
  });

  describe('validación por bloque (AUD-007)', () => {
    it('rechaza contenido con tipos incorrectos', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_hero_bad',
        type: 'hero',
        content: { title: 123 },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza action no HTTPS y tipos de campo no permitidos en lead_form', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_lead_bad',
        type: 'lead_form',
        content: {
          action: 'http://insecure.example/contact',
          fields: [{ id: 'f1', name: 'file', label: 'File', type: 'file', required: false }],
        },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (error) {
        const issues = (error as PageValidationError).issues;
        expect(issues.some((issue) => issue.code === 'invalid_scheme')).toBe(true);
        expect(issues.some((issue) => issue.code === 'unknown_property')).toBe(true);
      }
    });

    it('acepta una galería con ImageValue plano', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_gallery_ok',
        type: 'gallery',
        content: {
          headingLevel: 1,
          images: [
            {
              id: 'g1',
              src: 'https://example.com/a.jpg',
              alt: 'Gym floor',
              width: 800,
              height: 600,
            },
          ],
        },
      });

      expect(() => validatePage(page)).not.toThrow();
    });

    it('acepta overrides responsive y rechaza CSS crudo en ellos', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_responsive',
        type: 'hero',
        content: { headingLevel: 1 },
        responsive: {
          tablet: {
            padding: { top: '1rem', right: '1rem', bottom: '1rem', left: '1rem' },
          },
          mobile: {
            backgroundColor: { source: 'custom', value: '#ffffff' },
          },
        },
      });

      expect(() => validatePage(page)).not.toThrow();

      page.blocks[0]!.responsive!.mobile = {
        backgroundColor: { source: 'custom', value: 'red; } body { color: red' },
      };
      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('acepta containers con hijos y valida el árbol', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'container_1',
          type: 'container',
          content: {},
          children: [
            { id: 'child_heading', type: 'heading', content: { headingLevel: 2, text: 'Child' } },
          ],
        },
      );

      expect(() => validatePage(page)).not.toThrow();

      const duplicate = structuredClone(page);
      duplicate.blocks[1]!.children!.push({
        id: 'hero_root',
        type: 'text',
        content: {},
      });
      expect(() => validatePage(duplicate)).toThrow(PageValidationError);

      const skipped = createDefaultPage(structuredClone(validSettings));
      skipped.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'container_1',
          type: 'container',
          content: {},
          children: [
            { id: 'child_heading', type: 'heading', content: { headingLevel: 3, text: 'Skip' } },
          ],
        },
      );
      expect(() => validatePage(skipped)).toThrow(PageValidationError);
    });

    it('valida la dirección fila/columna de los containers', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'container_row',
          type: 'container',
          content: { direction: 'row' },
          children: [{ id: 'row_child', type: 'text', content: { text: 'Row child' } }],
        },
        { id: 'container_column', type: 'container', content: { direction: 'column' } },
        { id: 'container_legacy', type: 'container', content: {} },
      );

      expect(() => validatePage(page)).not.toThrow();

      const invalid = structuredClone(page);
      invalid.blocks[1]!.content['direction'] = 'diagonal';
      expect(() => validatePage(invalid)).toThrow(PageValidationError);
    });

    it('rechaza hijos en bloques que no son container y profundidad excesiva', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'hero_root',
        type: 'hero',
        content: { headingLevel: 1 },
        children: [{ id: 'child', type: 'text', content: {} }],
      });
      expect(() => validatePage(page)).toThrow(PageValidationError);

      const deep = createDefaultPage(structuredClone(validSettings));
      deep.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'c1',
          type: 'container',
          content: {},
          children: [
            {
              id: 'c2',
              type: 'container',
              content: {},
              children: [
                {
                  id: 'c3',
                  type: 'container',
                  content: {},
                  children: [
                    {
                      id: 'c4',
                      type: 'container',
                      content: {},
                      children: [
                        {
                          id: 'c5',
                          type: 'container',
                          content: {},
                          children: [
                            {
                              id: 'c6',
                              type: 'container',
                              content: {},
                              children: [{ id: 'c7', type: 'text', content: {} }],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      );
      expect(() => validatePage(deep)).toThrow(PageValidationError);
    });

    it('acepta containers anidados en fila/columna hasta la profundidad 5', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'row_root',
          type: 'container',
          content: { direction: 'row', gapRow: '0px', gapColumn: '0px' },
          children: [
            {
              id: 'col_one',
              type: 'container',
              content: { direction: 'column', contentWidth: 'full', width: '35%' },
              children: [
                {
                  id: 'nested_row',
                  type: 'container',
                  content: {
                    direction: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                    wrap: 'wrap',
                  },
                  children: [
                    {
                      id: 'nested_col',
                      type: 'container',
                      content: { direction: 'column', width: '350px', minHeight: '0px' },
                      children: [{ id: 'leaf_text', type: 'text', content: { text: 'Leaf' } }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      );

      expect(() => validatePage(page)).not.toThrow();
    });

    it('rechaza valores inválidos de layout en Container', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'hero_root', type: 'hero', content: { headingLevel: 1 } },
        {
          id: 'invalid_container',
          type: 'container',
          content: {
            direction: 'diagonal',
            contentWidth: 'wide',
            width: 'calc(100% - 1px)',
            minHeight: 'auto',
            justifyContent: 'start',
            alignItems: 'baseline',
            gapRow: '1vh; color:red',
            gapColumn: 'url(x)',
            wrap: 'wrap-reverse',
            alignContent: 'normal',
          },
        },
      );

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('conserva el código del schema y marca campos desconocidos', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_hero_codes',
        type: 'hero',
        content: {
          headingLevel: 1,
          ctaUrl: 'javascript:alert(1)',
          extra: 'not-in-schema',
        },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (error) {
        const issues = (error as PageValidationError).issues;
        expect(issues.some((issue) => issue.code === 'invalid_scheme')).toBe(true);
        expect(issues.some((issue) => issue.code === 'unknown_property')).toBe(true);
      }
    });
  });

  describe('jerarquía de headings a nivel página', () => {
    it('acepta h1 → h2 → h3', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
        { id: 'h_features', type: 'features', content: { headingLevel: 2 } },
        { id: 'h_faq', type: 'faq', content: { headingLevel: 3 } },
      );

      expect(() => validatePage(page)).not.toThrow();
    });

    it('rechaza páginas sin h1', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({ id: 'h_features', type: 'features', content: { headingLevel: 2 } });

      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (error) {
        const issues = (error as PageValidationError).issues;
        expect(issues).toHaveLength(1);
        expect(issues[0]?.code).toBe('invalid_heading_level');
      }
    });

    it('rechaza más de un h1', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'h_hero_1', type: 'hero', content: { headingLevel: 1 } },
        { id: 'h_hero_2', type: 'hero', content: { headingLevel: 1 } },
      );

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza saltos de nivel', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
        { id: 'h_features', type: 'features', content: { headingLevel: 3 } },
      );

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza que la página empiece por h2', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push(
        { id: 'h_features', type: 'features', content: { headingLevel: 2 } },
        { id: 'h_hero', type: 'hero', content: { headingLevel: 1 } },
      );

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });
  });

  describe('límites de tamaño', () => {
    it('rechaza más de 100 bloques', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks = Array.from({ length: 101 }, (_, i) => ({
        id: `b_${i}`,
        type: 'hero',
        content: {},
      }));

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza más de 32 colores globales', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.globalSettings.colors = Array.from({ length: 33 }, (_, i) => ({
        id: `c_${i}`,
        name: `Color ${i}`,
        value: '#000000',
      }));

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza más de 16 fuentes globales', () => {
      const settings = structuredClone(validSettings);
      settings.fonts = [
        ...settings.fonts,
        ...Array.from({ length: 15 }, (_, i) => ({
          id: `f_${i}`,
          name: `Font ${i}`,
          family: 'Inter',
          fallback: 'sans-serif',
          weights: [400] as FontWeight[],
        })),
      ];
      const page = createDefaultPage(settings);

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza más de 9 pesos por fuente', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.globalSettings.fonts[0]!.weights = [100, 200, 300, 400, 500, 600, 700, 800, 900, 400];

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza SEO title de más de 2000 caracteres', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.seo.title = 'a'.repeat(2001);

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza más de 50 nodos JSON-LD', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.seo.jsonLd = Array.from({ length: 51 }, () => ({
        '@type': 'ExerciseGym' as const,
        name: 'Gym',
      }));

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza content con más de 200 claves', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_content',
        type: 'hero',
        content: Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`k${i}`, 'x'])),
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza alt de imagen de más de 500 caracteres', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_image',
        type: 'hero',
        content: {
          image: {
            src: 'https://example.com/a.jpg',
            alt: 'a'.repeat(501),
            width: 100,
            height: 100,
          },
        },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });

    it('rechaza customClass con más de 20 tokens', () => {
      const page = createDefaultPage(structuredClone(validSettings));
      page.blocks.push({
        id: 'b_class',
        type: 'hero',
        content: {},
        advanced: {
          customClass: Array.from({ length: 21 }, (_, i) => `c${i}`).join(' '),
        },
      });

      expect(() => validatePage(page)).toThrow(PageValidationError);
    });
  });

  it('valida el fondo global y rechaza tokens o ángulos inválidos', () => {
    const page = createDefaultPage(structuredClone(validSettings));
    page.globalSettings.background = {
      color: { source: 'global', tokenId: 'primary' },
      gradient: {
        from: { source: 'custom', value: '#000000' },
        to: { source: 'global', tokenId: 'secondary' },
        angle: 90,
      },
    };
    const validated = validatePage(page);
    expect(validated.globalSettings.background).toEqual(page.globalSettings.background);

    const invalidToken = createDefaultPage(structuredClone(validSettings));
    invalidToken.globalSettings.background = {
      color: { source: 'global', tokenId: 'missing' },
    };
    expect(() => validatePage(invalidToken)).toThrow(PageValidationError);
    try {
      validatePage(invalidToken);
    } catch (error) {
      const err = error as PageValidationError;
      expect(
        err.issues.some(
          (issue) =>
            issue.code === 'unknown_global_token' &&
            issue.path === 'globalSettings.background.color',
        ),
      ).toBe(true);
    }

    const invalidGradientToken = createDefaultPage(structuredClone(validSettings));
    invalidGradientToken.globalSettings.background = {
      gradient: {
        from: { source: 'global', tokenId: 'primary' },
        to: { source: 'global', tokenId: 'missing' },
        angle: 90,
      },
    };
    expect(() => validatePage(invalidGradientToken)).toThrow(PageValidationError);
    try {
      validatePage(invalidGradientToken);
    } catch (error) {
      const err = error as PageValidationError;
      expect(
        err.issues.some(
          (issue) =>
            issue.code === 'unknown_global_token' &&
            issue.path === 'globalSettings.background.gradient.to',
        ),
      ).toBe(true);
    }

    const invalidAngle = createDefaultPage(structuredClone(validSettings));
    invalidAngle.globalSettings.background = {
      gradient: {
        from: { source: 'global', tokenId: 'primary' },
        to: { source: 'global', tokenId: 'secondary' },
        angle: 361,
      },
    };
    expect(() => validatePage(invalidAngle)).toThrow(PageValidationError);
    try {
      validatePage(invalidAngle);
    } catch (error) {
      const err = error as PageValidationError;
      expect(err.issues.some((issue) => issue.code === 'out_of_range')).toBe(true);
    }
  });

  it('valida estilos hover y rechaza tokens globales inexistentes', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_hover',
      type: 'hero',
      content: {},
      styles: {
        hover: {
          color: { source: 'global', tokenId: 'primary' },
          opacity: 0.5,
        },
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    const invalid = createDefaultPage(validSettings);
    invalid.blocks.push({
      id: 'b_hover_invalid',
      type: 'hero',
      content: {},
      styles: {
        hover: {
          color: { source: 'global', tokenId: 'missing' },
        },
      },
    });
    expect(() => validatePage(invalid)).toThrow(PageValidationError);
    try {
      validatePage(invalid);
    } catch (error) {
      const err = error as PageValidationError;
      expect(
        err.issues.some(
          (issue) => issue.code === 'unknown_global_token' && issue.path.includes('hover.color'),
        ),
      ).toBe(true);
    }
  });

  it('valida IDs de embed de vídeo con allowlist y rechaza IDs inseguros', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push(
      {
        id: 'video_file_1',
        type: 'video',
        content: {
          headingLevel: 1,
          source: 'file',
          videoUrl: 'https://example.com/video.mp4',
        },
      },
      {
        id: 'video_yt_1',
        type: 'video',
        content: {
          headingLevel: 2,
          source: 'youtube-nocookie',
          videoId: 'dQw4w9WgXcQ',
        },
      },
      {
        id: 'video_vimeo_1',
        type: 'video',
        content: {
          headingLevel: 2,
          source: 'vimeo',
          videoId: '76979871',
        },
      },
    );
    expect(() => validatePage(page)).not.toThrow();

    for (const videoId of ['', 'short', 'bad<>', '../evil', 'a'.repeat(65)]) {
      const invalid = createDefaultPage(validSettings);
      invalid.blocks.push({
        id: 'video_embed_invalid',
        type: 'video',
        content: {
          headingLevel: 1,
          source: 'youtube-nocookie',
          videoId,
        },
      });
      expect(() => validatePage(invalid)).toThrow(PageValidationError);
      try {
        validatePage(invalid);
      } catch (error) {
        const err = error as PageValidationError;
        expect(
          err.issues.some(
            (issue) => issue.code === 'invalid_embed' && issue.path === 'blocks[0].content.videoId',
          ),
        ).toBe(true);
      }
    }
  });

  it('valida coordenadas del embed de OpenStreetMap en Map', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'map_embed_valid',
      type: 'map',
      content: {
        headingLevel: 1,
        source: 'openstreetmap',
        latitude: '40.7128',
        longitude: '-74.0060',
        zoom: 15,
        address: 'New York',
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    for (const patch of [
      { latitude: '91' },
      { latitude: 'abc' },
      { longitude: '-181' },
      { longitude: '181.5' },
      { zoom: 0 },
      { zoom: 20 },
      { zoom: 15.5 },
    ]) {
      const invalid = createDefaultPage(validSettings);
      invalid.blocks.push({
        id: 'map_embed_invalid',
        type: 'map',
        content: {
          headingLevel: 1,
          source: 'openstreetmap',
          latitude: '40.7128',
          longitude: '-74.0060',
          zoom: 15,
          ...patch,
        },
      });
      expect(() => validatePage(invalid)).toThrow(PageValidationError);
      try {
        validatePage(invalid);
      } catch (error) {
        const err = error as PageValidationError;
        expect(err.issues.some((issue) => issue.code === 'invalid_coordinates')).toBe(true);
      }
    }
  });

  it('valida transiciones CSS y rechaza rangos o easings inválidos', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_transition',
      type: 'hero',
      content: {},
      styles: {
        transition: { duration: 250, easing: 'ease-in-out', delay: 50 },
      },
    });
    const validated = validatePage(page);
    expect(validated.blocks[0]?.styles?.transition).toEqual({
      duration: 250,
      easing: 'ease-in-out',
      delay: 50,
    });

    for (const transition of [
      { duration: -1, easing: 'ease' as const },
      { duration: 5001, easing: 'ease' as const },
      { duration: 200, easing: 'ease' as const, delay: 5001 },
      { duration: 200, easing: 'bounce' as unknown as 'ease' },
    ]) {
      const invalid = createDefaultPage(validSettings);
      invalid.blocks.push({
        id: 'b_transition_invalid',
        type: 'hero',
        content: {},
        styles: { transition },
      });
      expect(() => validatePage(invalid)).toThrow(PageValidationError);
    }
  });

  it('valida tokens de hover en estilos responsive por dispositivo', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_responsive_hover',
      type: 'hero',
      content: {},
      responsive: {
        tablet: {
          hover: {
            color: { source: 'global', tokenId: 'primary' },
            opacity: 0.7,
          },
        },
        mobile: {
          hover: {
            opacity: 0.5,
          },
        },
      },
    });
    expect(() => validatePage(page)).not.toThrow();

    const invalid = createDefaultPage(validSettings);
    invalid.blocks.push({
      id: 'b_responsive_hover_invalid',
      type: 'hero',
      content: {},
      responsive: {
        tablet: {
          hover: {
            color: { source: 'global', tokenId: 'missing' },
          },
        },
      },
    });
    expect(() => validatePage(invalid)).toThrow(PageValidationError);
    try {
      validatePage(invalid);
    } catch (error) {
      const err = error as PageValidationError;
      expect(
        err.issues.some(
          (issue) =>
            issue.code === 'unknown_global_token' &&
            issue.path === 'blocks[0].responsive.tablet.hover.color',
        ),
      ).toBe(true);
    }
  });

  it('acepta y canonicaliza customCss seguro por bloque', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_custom_css',
      type: 'hero',
      content: {},
      customCss: '  COLOR: var(--sb-c-primary);\n letter-spacing: -0.02em; margin-left: auto; ',
    });
    const validated = validatePage(page);
    expect(validated.blocks[0]?.customCss).toBe(
      'color: var(--sb-c-primary);\nletter-spacing: -0.02em;\nmargin-left: auto;',
    );
    expect(() => validatePage(validated)).not.toThrow();

    const empty = createDefaultPage(validSettings);
    empty.blocks.push({ id: 'b_empty_css', type: 'hero', content: {}, customCss: '   ' });
    expect(validatePage(empty).blocks[0]?.customCss).toBeUndefined();
  });

  it('rechaza customCss inválido y tokens desconocidos con issue localizado', () => {
    const cases: Array<[string, string]> = [
      ['color: #fff; } body { color: blue;', 'invalid_custom_css'],
      ['position: fixed;', 'invalid_custom_css'],
      ['background-image: url(https://example.com/x.png);', 'invalid_custom_css'],
      ['color: #fff !important;', 'invalid_custom_css'],
      ['font-size: calc(1rem + 1px);', 'invalid_custom_css'],
      ['color: var(--sb-c-missing);', 'unknown_global_token'],
    ];
    for (const [customCss, code] of cases) {
      const page = createDefaultPage(validSettings);
      page.blocks.push({ id: 'b_bad_css', type: 'hero', content: {}, customCss });
      expect(() => validatePage(page)).toThrow(PageValidationError);
      try {
        validatePage(page);
      } catch (error) {
        const err = error as PageValidationError;
        expect(
          err.issues.some((issue) => issue.code === code && issue.path === 'blocks[0].customCss'),
        ).toBe(true);
      }
    }
  });

  it('valida customCss en bloques hijos anidados', () => {
    const page = createDefaultPage(validSettings);
    page.blocks.push({
      id: 'b_parent',
      type: 'container',
      content: {},
      children: [
        {
          id: 'b_child',
          type: 'hero',
          content: {},
          customCss: 'color: #112233; padding-top: 1rem;',
        },
      ],
    });
    const validated = validatePage(page);
    expect(validated.blocks[0]?.children?.[0]?.customCss).toBe(
      'color: #112233;\npadding-top: 1rem;',
    );

    const invalid = createDefaultPage(validSettings);
    invalid.blocks.push({
      id: 'b_parent_bad',
      type: 'container',
      content: {},
      children: [{ id: 'b_child_bad', type: 'hero', content: {}, customCss: 'display: none;' }],
    });
    expect(() => validatePage(invalid)).toThrow(PageValidationError);
    try {
      validatePage(invalid);
    } catch (error) {
      const err = error as PageValidationError;
      expect(
        err.issues.some(
          (issue) =>
            issue.code === 'invalid_custom_css' && issue.path === 'blocks[0].children[0].customCss',
        ),
      ).toBe(true);
    }
  });

  it('acepta y valida botones globales con tokens y longitudes no negativas', () => {
    const buttons = {
      color: { source: 'global' as const, tokenId: 'primary' },
      backgroundColor: { source: 'custom' as const, value: '#112233' },
      borderRadius: '8px',
      paddingY: '0.5rem',
      paddingX: '1rem',
    };
    const page = createDefaultPage({ ...validSettings, buttons });
    const validated = validatePage(page);
    expect(validated.globalSettings.buttons).toEqual(buttons);

    const invalidCases: Array<[Record<string, unknown>, string, string]> = [
      [
        { color: { source: 'global', tokenId: 'missing' } },
        'unknown_global_token',
        'globalSettings.buttons.color',
      ],
      [
        { backgroundColor: { source: 'global', tokenId: 'missing' } },
        'unknown_global_token',
        'globalSettings.buttons.backgroundColor',
      ],
      [
        { color: { source: 'custom', value: 'red' } },
        'invalid_color',
        'globalSettings.buttons.color.value',
      ],
      [{ borderRadius: '-4px' }, 'invalid_length', 'globalSettings.buttons.borderRadius'],
      [{ paddingY: '-1rem' }, 'invalid_length', 'globalSettings.buttons.paddingY'],
      [{ paddingX: 'calc(1rem + 1px)' }, 'invalid_length', 'globalSettings.buttons.paddingX'],
      [{ extra: '1rem' }, 'unknown_property', 'globalSettings.buttons'],
    ];
    for (const [invalidButtons, code, path] of invalidCases) {
      const invalid = createDefaultPage({
        ...validSettings,
        buttons: invalidButtons as NonNullable<GlobalSettings['buttons']>,
      });
      expect(() => validatePage(invalid)).toThrow(PageValidationError);
      try {
        validatePage(invalid);
      } catch (error) {
        const err = error as PageValidationError;
        expect(err.issues.some((issue) => issue.code === code && issue.path === path)).toBe(true);
      }
    }
  });
});

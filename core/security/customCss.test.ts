import { describe, it, expect } from 'vitest';
import {
  MAX_CUSTOM_CSS_DECLARATIONS,
  MAX_CUSTOM_CSS_LENGTH,
  MAX_CUSTOM_CSS_VALUE_LENGTH,
  extractCustomCssColorTokens,
  parseCustomCss,
  serializeCustomCss,
  type CustomCssDeclaration,
} from './customCss';

function expectOk(input: string): CustomCssDeclaration[] {
  const result = parseCustomCss(input);
  expect(result.ok).toBe(true);
  return result.ok ? result.declarations : [];
}

function expectInvalid(input: string): void {
  const result = parseCustomCss(input);
  expect(result.ok).toBe(false);
}

describe('core/security/customCss', () => {
  it('parses allowed declarations and canonicalizes property, value and whitespace', () => {
    const declarations = expectOk(`
      COLOR: var(--sb-c-primary);
      padding-top: 1rem;
      Margin-Left: auto;
      letter-spacing: -0.02em;
      line-height: 1.5;
      opacity: .8;
      text-transform: uppercase;
      width: auto;
      border-radius: 50%;
      gap: 0.5rem;
    `);
    expect(declarations).toEqual([
      { property: 'color', value: 'var(--sb-c-primary)' },
      { property: 'padding-top', value: '1rem' },
      { property: 'margin-left', value: 'auto' },
      { property: 'letter-spacing', value: '-0.02em' },
      { property: 'line-height', value: '1.5' },
      { property: 'opacity', value: '.8' },
      { property: 'text-transform', value: 'uppercase' },
      { property: 'width', value: 'auto' },
      { property: 'border-radius', value: '50%' },
      { property: 'gap', value: '0.5rem' },
    ]);
    expect(serializeCustomCss(declarations)).toBe(
      [
        'color: var(--sb-c-primary);',
        'padding-top: 1rem;',
        'margin-left: auto;',
        'letter-spacing: -0.02em;',
        'line-height: 1.5;',
        'opacity: .8;',
        'text-transform: uppercase;',
        'width: auto;',
        'border-radius: 50%;',
        'gap: 0.5rem;',
      ].join('\n'),
    );
  });

  it('accepts empty input and returns no declarations', () => {
    expect(parseCustomCss('')).toEqual({ ok: true, declarations: [] });
    expect(parseCustomCss('  \n ;; ')).toEqual({ ok: true, declarations: [] });
  });

  it('rejects selectors, at-rules, urls, functions and !important', () => {
    const vectors = [
      'body { color: red; }',
      'color: red; } .sb-other { color: blue; }',
      '@import url("https://evil.example/x.css");',
      'background-image: url(https://evil.example/x.png);',
      'color: #fff !important',
      'width: calc(100% - 1rem)',
      'width: clamp(1rem, 2vw, 3rem)',
      'width: min(100%, 20rem)',
      'width: max(10px, 1rem)',
      'color: expression(alert(1))',
      'content: "x"',
      'color: #fff; /* comment */',
      'font-family: "Inter", sans-serif',
      'color: \\72 ed',
    ];
    for (const vector of vectors) {
      expectInvalid(vector);
    }
  });

  it('rejects properties outside the allowlist and dangerous layout properties', () => {
    const properties = [
      'position: fixed',
      'z-index: 9999',
      'display: none',
      'pointer-events: none',
      'background-image: linear-gradient(red, blue)',
      'font-family: Inter',
      'transition: all 1s',
      'animation: spin 1s',
      'transform: scale(2)',
      'filter: blur(4px)',
      'clip-path: circle(50%)',
      'cursor: url(https://evil.example/c.cur), auto',
      'behavior: url(x.htc)',
      '-moz-binding: url(x.xml)',
      '--custom: red',
    ];
    for (const property of properties) {
      expectInvalid(property);
      expectInvalid(`color: red; ${property};`);
    }
  });

  it('rejects invalid colors, lengths, enums, opacity and variable syntax', () => {
    const values = [
      'color: red',
      'color: #gggggg',
      'color: rgb(999, 0, 0)',
      'color: var(--other-token)',
      'color: var(--sb-f-body)',
      'font-size: -1rem',
      'font-size: calc(1rem + 1px)',
      'padding-left: -4px',
      'padding-left: auto',
      'margin-left: 10', // missing unit, not auto
      'width: -10px',
      'line-height: -1.5',
      'opacity: 2',
      'opacity: -0.1',
      'opacity: 1.1',
      'font-weight: 950',
      'font-style: oblique 10deg',
      'text-align: center !important',
      'text-transform: full-width',
      'letter-spacing: 1rem 2rem',
      'border-radius: 4px 8px',
      'color:',
      ': red',
      'color red',
    ];
    for (const value of values) {
      expectInvalid(value);
    }
  });

  it('enforces length, declaration count, value length and control character limits', () => {
    expectInvalid('color: red;'.repeat(Math.floor(MAX_CUSTOM_CSS_LENGTH / 11) + 1));
    const many = Array.from({ length: MAX_CUSTOM_CSS_DECLARATIONS + 1 }, () => 'color: #fff;').join(
      ' ',
    );
    expectInvalid(many);
    expectOk(Array.from({ length: MAX_CUSTOM_CSS_DECLARATIONS }, () => 'color: #fff;').join(' '));
    expectInvalid(`color: ${'#fff '.repeat(Math.ceil(MAX_CUSTOM_CSS_VALUE_LENGTH / 4))}`);
    expectInvalid('color: #fff\u0000');
    expectInvalid('color: #fff\u0007');
    expectInvalid('color: "red"');
    expectInvalid("color: 'red'");
    expectInvalid('color: #fff\n; color: \\72 ed;');
    expect(parseCustomCss(123 as unknown as string).ok).toBe(false);
  });

  it('extracts color tokens referenced by values', () => {
    const declarations = expectOk(
      'color: var(--sb-c-primary); background-color: var(--sb-c-secondary); border-color: var(--sb-c-primary);',
    );
    expect(extractCustomCssColorTokens(declarations)).toEqual(['primary', 'secondary']);
    expect(extractCustomCssColorTokens(expectOk('color: #fff;'))).toEqual([]);
  });
});

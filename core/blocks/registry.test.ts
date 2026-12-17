// core/blocks/registry.test.ts
import { afterEach, describe, expect, it } from 'vitest';
import type { BlockSchema } from '../types/schema';
import { createDefaultPage } from '../page/defaultPage';
import { createDefaultSettings } from '../page/defaultSettings';
import { PageValidationError, validatePage } from '../validators/validatePage';
import {
  BlockRegistryError,
  createBlockSchemaLookup,
  getBlockSchema,
  registerBlockSchemas,
} from './registry';

const promo: BlockSchema = {
  type: 'promo_banner',
  label: 'Promo Banner',
  icon: 'megaphone',
  category: 'content',
  properties: [
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 1 },
    { name: 'title', label: 'Title', type: 'text', defaultValue: 'Hello' },
  ],
  defaults: { headingLevel: 1, title: 'Hello' },
};

const disposers: Array<() => void> = [];

afterEach(() => {
  while (disposers.length > 0) {
    disposers.pop()?.();
  }
});

function pageWithPromo() {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks.push({
    id: 'promo_1',
    type: 'promo_banner',
    content: { headingLevel: 1, title: 'Summer offer' },
  });
  return page;
}

describe('extensible block registry', () => {
  it('exposes registered schemas globally and removes them with the disposer', () => {
    const dispose = registerBlockSchemas([promo]);
    disposers.push(dispose);

    expect(getBlockSchema('promo_banner')).toBe(promo);
    expect(() => validatePage(pageWithPromo())).not.toThrow();

    dispose();
    expect(getBlockSchema('promo_banner')).toBeUndefined();
    expect(() => validatePage(pageWithPromo())).toThrow(PageValidationError);
  });

  it('validates per-call extra schemas without global registration', () => {
    const page = pageWithPromo();
    expect(() => validatePage(page, { blocks: [promo] })).not.toThrow();
    expect(getBlockSchema('promo_banner')).toBeUndefined();

    // Isolated lookup includes built-ins plus the extras.
    const lookup = createBlockSchemaLookup([promo]);
    expect(lookup('promo_banner')).toBe(promo);
    expect(lookup('hero')).toBeDefined();
    expect(lookup('missing_block')).toBeUndefined();
  });

  it('rejects unknown properties and unknown types on custom blocks', () => {
    const page = pageWithPromo();
    page.blocks[0]!.content['extra'] = 'nope';
    try {
      validatePage(page, { blocks: [promo] });
      throw new Error('expected validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(PageValidationError);
      const issues = (error as PageValidationError).issues;
      expect(issues.some((issue) => issue.code === 'unknown_property')).toBe(true);
    }

    expect(() => validatePage(pageWithPromo())).toThrow(PageValidationError);
  });

  it('does not leak globally registered schemas into an isolated per-call lookup', () => {
    const dispose = registerBlockSchemas([promo]);
    disposers.push(dispose);

    expect(() => validatePage(pageWithPromo(), { blocks: [] })).toThrow(PageValidationError);
  });

  it('rejects collisions with built-in or already registered types', () => {
    expect(() => registerBlockSchemas([{ ...promo, type: 'hero' }])).toThrowError(
      BlockRegistryError,
    );
    try {
      registerBlockSchemas([{ ...promo, type: 'hero' }]);
    } catch (error) {
      expect((error as BlockRegistryError).code).toBe('block_type_exists');
    }

    const dispose = registerBlockSchemas([promo]);
    disposers.push(dispose);
    expect(() => registerBlockSchemas([promo])).toThrowError(BlockRegistryError);

    expect(() => createBlockSchemaLookup([promo, promo])).toThrowError(BlockRegistryError);
  });

  it('validates schemas atomically and fails closed', () => {
    const invalid: BlockSchema = { ...promo, type: 'Invalid-Type', label: 'Bad' };
    expect(() => registerBlockSchemas([{ ...promo, type: 'valid_extra' }, invalid])).toThrowError(
      BlockRegistryError,
    );
    expect(getBlockSchema('valid_extra')).toBeUndefined();

    const badCategory = {
      ...promo,
      type: 'bad_category',
      category: 'nope',
    } as unknown as BlockSchema;
    expect(() => createBlockSchemaLookup([badCategory])).toThrowError(BlockRegistryError);

    const badProperty = {
      ...promo,
      type: 'bad_property',
      properties: [{ name: 'x', label: 'X', type: 'unknown' }],
    } as unknown as BlockSchema;
    expect(() => createBlockSchemaLookup([badProperty])).toThrowError(BlockRegistryError);
  });
});

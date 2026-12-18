// svelte/blocks/registry.test.ts
import { afterEach, describe, expect, it } from 'vitest';
import type { BlockSchema } from '../../core/types/schema';
import { createDefaultPage } from '../../core/page/defaultPage';
import { createDefaultSettings } from '../../core/page/defaultSettings';
import { validatePage } from '../../core/validators/validatePage';
import { blockRegistry } from '../../core/blocks/registry';
import { renderPublishedPage } from '../publish/renderPage';
import { getBlockCss, getPageBlockCss } from '../publish/blockCss';
import { filterCatalogBlocks, PALETTE_GROUPS } from '../editor/widgetCatalog';
import { EditorStore } from '../stores/editorStore.svelte';
import HeroRenderer from './hero/HeroRenderer.svelte';
import HeroEditor from './hero/editor/HeroEditor.svelte';
import {
  BlockRegistryError,
  getBlockEditor,
  registerBlockPack,
  type BlockEditorProps,
  type BlockExtension,
} from './registry';

const promo: BlockSchema = {
  type: 'promo_banner',
  label: 'Promo Banner',
  icon: 'megaphone',
  category: 'content',
  properties: [
    { name: 'title', label: 'Title', type: 'text', defaultValue: 'Default promo' },
    { name: 'headingLevel', label: 'Heading Level', type: 'number', defaultValue: 1 },
    { name: 'subtitle', label: 'Subtitle', type: 'textarea', defaultValue: '' },
    { name: 'ctaText', label: 'Button Text', type: 'text', defaultValue: 'Go' },
    { name: 'ctaUrl', label: 'Button URL', type: 'url', defaultValue: '#go' },
  ],
  defaults: {
    title: 'Default promo',
    headingLevel: 1,
    subtitle: '',
    ctaText: 'Go',
    ctaUrl: '#go',
  },
};

const promoExtension: BlockExtension = {
  schema: promo,
  renderer: HeroRenderer as unknown as BlockExtension['renderer'],
  css: '.sb-promo_banner { color: rgb(1, 2, 3); }',
  editor: HeroEditor as unknown as BlockExtension['editor'],
};

const disposers: Array<() => void> = [];

afterEach(() => {
  while (disposers.length > 0) {
    disposers.pop()?.();
  }
});

function promoPage() {
  const page = createDefaultPage(createDefaultSettings());
  page.blocks.push({
    id: 'promo_1',
    type: 'promo_banner',
    content: structuredClone(promo.defaults),
  });
  return page;
}

describe('registerBlockPack', () => {
  it('registers schema, renderer, CSS, editor and palette catalog atomically', () => {
    const dispose = registerBlockPack([promoExtension]);
    disposers.push(dispose);

    const validated = validatePage(promoPage());
    const result = renderPublishedPage(validated, validated.globalSettings);
    expect(result.html).toContain('Default promo');
    expect(result.html).not.toContain('<script');
    expect(result.html).not.toMatch(/\son[a-z]+=/i);
    expect(result.css).toContain('.sb-promo_banner');
    expect(result.css).toContain('rgb(1, 2, 3)');
    expect(getBlockCss(['promo_banner'])).toContain('.sb-promo_banner');
    expect(getPageBlockCss(validated)).toContain('.sb-promo_banner');
    expect(getBlockEditor('promo_banner')).toBeTruthy();

    const catalogMatches = filterCatalogBlocks('promo');
    expect(catalogMatches.map((block) => block.type)).toContain('promo_banner');
    const contentGroup = PALETTE_GROUPS.find((group) => group.id === 'content');
    expect(contentGroup?.types).toContain('promo_banner');
  });

  it('renders registered blocks nested inside containers', () => {
    const dispose = registerBlockPack([promoExtension]);
    disposers.push(dispose);

    const page = createDefaultPage(createDefaultSettings());
    page.blocks.push({
      id: 'container_1',
      type: 'container',
      content: structuredClone(blockRegistry.container!.defaults),
      children: [
        {
          id: 'promo_nested',
          type: 'promo_banner',
          content: { ...structuredClone(promo.defaults), title: 'Nested promo' },
        },
      ],
    });

    const validated = validatePage(page);
    const result = renderPublishedPage(validated, validated.globalSettings);
    expect(result.html).toContain('Nested promo');
    expect(result.html).toContain('sb-promo_nested');
  });

  it('gives the editor store schema defaults and injects extension CSS in preview', () => {
    const dispose = registerBlockPack([promoExtension]);
    disposers.push(dispose);

    const store = new EditorStore();
    const block = store.addBlock('promo_banner');
    expect(block.content).toEqual(promo.defaults);
    expect(store.previewCss).toContain('.sb-promo_banner');
    expect(store.previewCss).toContain('@scope (.canvas-container)');
  });

  it('disposes every registry entry and leaves built-ins intact', () => {
    const dispose = registerBlockPack([promoExtension]);
    expect(filterCatalogBlocks('promo').some((block) => block.type === 'promo_banner')).toBe(true);

    dispose();
    expect(() => validatePage(promoPage())).toThrow();
    expect(getBlockCss(['promo_banner'])).not.toContain('.sb-promo_banner');
    expect(getBlockEditor('promo_banner')).toBeUndefined();
    expect(filterCatalogBlocks('promo').some((block) => block.type === 'promo_banner')).toBe(false);
    expect(blockRegistry.hero).toBeDefined();
  });

  it('fails closed on collisions and invalid extensions without partial state', () => {
    expect(() =>
      registerBlockPack([{ ...promoExtension, schema: { ...promo, type: 'hero' } }]),
    ).toThrowError(BlockRegistryError);
    expect(getBlockEditor('hero')).toBeUndefined();
    expect(filterCatalogBlocks('hero').some((block) => block.type === 'hero')).toBe(true);

    const dispose = registerBlockPack([promoExtension]);
    disposers.push(dispose);
    expect(() => registerBlockPack([promoExtension])).toThrowError(BlockRegistryError);

    expect(() =>
      registerBlockPack([
        {
          ...promoExtension,
          schema: { ...promo, type: 'bad_extension' },
          renderer: null as unknown as BlockExtension['renderer'],
        },
      ]),
    ).toThrowError(BlockRegistryError);
    expect(filterCatalogBlocks('bad_extension')).toHaveLength(0);
  });

  it('supports custom editors typed with BlockEditorProps', () => {
    const dispose = registerBlockPack([
      {
        ...promoExtension,
        editor: HeroEditor as unknown as BlockExtension['editor'],
      },
    ]);
    disposers.push(dispose);
    const editor = getBlockEditor('promo_banner');
    expect(editor).toBeDefined();
    // Type-level check: the editor contract is compatible with a content updater.
    const props: BlockEditorProps = {
      content: { ...promo.defaults },
      onchange: () => {},
    };
    expect(props.content['title']).toBe('Default promo');
  });
});

// @vitest-environment jsdom
import { afterEach, describe, it, expect } from 'vitest';
import { tick } from 'svelte';
import { render, fireEvent, within } from '@testing-library/svelte';
import PropertiesPanel from './PropertiesPanel.svelte';
import { EditorStore } from '../stores/editorStore.svelte';
import { registerBlockPack } from '../blocks/registry';
import HeroRenderer from '../blocks/hero/HeroRenderer.svelte';
import type { BlockSchema } from '../../core/types/schema';

const panelDisposers: Array<() => void> = [];

afterEach(() => {
  while (panelDisposers.length > 0) {
    panelDisposers.pop()?.();
  }
});

describe('svelte/editor/PropertiesPanel', () => {
  it('renders the generic schema editor for registered pack blocks without a custom editor', async () => {
    const schema: BlockSchema = {
      type: 'promo_panel_test',
      label: 'Promo Panel Test',
      icon: 'megaphone',
      category: 'content',
      properties: [{ name: 'title', label: 'Title', type: 'text', defaultValue: 'Promo title' }],
      defaults: { title: 'Promo title' },
    };
    panelDisposers.push(
      registerBlockPack([
        {
          schema,
          renderer: HeroRenderer as unknown as Parameters<
            typeof registerBlockPack
          >[0][number]['renderer'],
        },
      ]),
    );
    const store = new EditorStore();
    const block = store.addBlock('promo_panel_test');
    store.selectBlock(block.id);
    const { getByRole, getByLabelText } = render(PropertiesPanel, { props: { store } });

    expect(getByRole('heading', { name: 'Edit Promo Panel Test' })).toBeTruthy();
    const title = getByLabelText('Title') as HTMLInputElement;
    expect(title.value).toBe('Promo title');
    await fireEvent.input(title, { target: { value: 'Updated promo' } });
    expect(store.selectedBlock?.content['title']).toBe('Updated promo');
  });

  it('renders empty message when no block is selected', () => {
    const store = new EditorStore();
    const { getByText } = render(PropertiesPanel, { props: { store } });

    expect(getByText('Select a block to edit its properties')).toBeTruthy();
  });

  it('shows 3 tabs and content tab active by default with hero fields', () => {
    const store = new EditorStore();
    store.addBlock('hero');
    const block = store.blocks[0]!;
    store.selectBlock(block.id);

    const { getAllByRole, getByRole } = render(PropertiesPanel, { props: { store } });

    expect(getByRole('heading', { name: 'Edit Hero' })).toBeTruthy();
    const tabs = getAllByRole('tab');
    expect(tabs.length).toBe(3);

    const titleInput = getByRole('textbox', { name: /^Title$/ }) as HTMLInputElement;
    expect(titleInput).toBeTruthy();
    expect(titleInput.value).toBe('Build Beautiful High-Performance Pages');
  });

  it('shows heading editor fields and updates the block', async () => {
    const store = new EditorStore();
    store.addBlock('hero');
    const heading = store.addBlock('heading');
    store.selectBlock(heading.id);

    const { getByRole, getByLabelText, getByText } = render(PropertiesPanel, {
      props: { store },
    });

    expect(getByRole('heading', { name: 'Edit Heading' })).toBeTruthy();
    const title = getByLabelText('Title') as HTMLTextAreaElement;
    expect(title.value).toBe('A clear section heading');
    await fireEvent.input(title, { target: { value: 'Heading from panel' } });
    expect(store.selectedBlock?.content['text']).toBe('Heading from panel');

    await fireEvent.input(getByLabelText('Link'), {
      target: { value: 'https://example.com/section' },
    });
    expect(store.selectedBlock?.content['link']).toBe('https://example.com/section');

    await fireEvent.change(getByLabelText('HTML tag'), { target: { value: '3' } });
    expect(store.selectedBlock?.content['headingLevel']).toBe(3);
    expect(getByText(/Accessible structure matters/)).toBeTruthy();
  });

  it('shows container layout controls and updates the block', async () => {
    const store = new EditorStore();
    const block = store.addBlock('container');
    store.selectBlock(block.id);

    const { getByLabelText, getByRole } = render(PropertiesPanel, { props: { store } });

    const direction = getByRole('group', { name: 'Direction' });
    expect(
      within(direction).getByRole('button', { name: 'Column' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await fireEvent.click(within(direction).getByRole('button', { name: 'Row' }));
    expect(store.selectedBlock?.content['direction']).toBe('row');
    expect(
      within(direction).getByRole('button', { name: 'Row' }).getAttribute('aria-pressed'),
    ).toBe('true');

    await fireEvent.change(getByLabelText('Content width'), { target: { value: 'full' } });
    await fireEvent.input(getByLabelText('Width'), { target: { value: '50' } });
    await fireEvent.input(getByLabelText('Row gap'), { target: { value: '1rem' } });
    expect(store.selectedBlock?.content['contentWidth']).toBe('full');
    expect(store.selectedBlock?.content['width']).toBe('50%');
    expect(store.selectedBlock?.content['gapRow']).toBe('1rem');
  });

  it('switches to Style tab and displays style controls', async () => {
    const store = new EditorStore();
    store.addBlock('hero');
    const block = store.blocks[0]!;
    store.selectBlock(block.id);

    const { getByRole, queryByRole, getByText } = render(PropertiesPanel, { props: { store } });

    const styleTab = getByRole('tab', { name: 'Style' });
    await fireEvent.click(styleTab);

    expect(queryByRole('textbox', { name: /^Title$/ })).toBeNull();
    expect(getByText('Background Color')).toBeTruthy();
    expect(getByText('Text Color')).toBeTruthy();
    expect(getByText('Padding')).toBeTruthy();
    expect(getByText('Margin')).toBeTruthy();
    expect(getByText('Typography')).toBeTruthy();
    expect(getByText('Border')).toBeTruthy();
    expect(getByText('Border radius')).toBeTruthy();
    expect(getByText('Shadow')).toBeTruthy();
    expect(getByText('Opacity')).toBeTruthy();
    expect(getByText('Gradient')).toBeTruthy();
  });

  it('updates shadow, radius and opacity from Style tab controls', async () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.selectBlock(block.id);

    const { getByRole, getByLabelText } = render(PropertiesPanel, { props: { store } });
    await fireEvent.click(getByRole('tab', { name: 'Style' }));

    const shadow = getByLabelText('Shadow') as HTMLSelectElement;
    await fireEvent.change(shadow, { target: { value: 'md' } });
    expect(store.selectedBlock?.styles?.shadow).toBe('md');

    const radius = getByLabelText('Border radius') as HTMLInputElement;
    await fireEvent.change(radius, { target: { value: '8px' } });
    expect(store.selectedBlock?.styles?.borderRadius).toBe('8px');

    const opacity = getByLabelText('Opacity') as HTMLInputElement;
    await fireEvent.change(opacity, { target: { value: '0.5' } });
    expect(store.selectedBlock?.styles?.opacity).toBe(0.5);
  });

  it('switches to Advanced tab and displays anchorId and customClass fields', async () => {
    const store = new EditorStore();
    store.addBlock('hero');
    const block = store.blocks[0]!;
    store.selectBlock(block.id);

    const { getByRole, queryByRole, getByLabelText } = render(PropertiesPanel, {
      props: { store },
    });

    const advancedTab = getByRole('tab', { name: 'Advanced' });
    await fireEvent.click(advancedTab);

    expect(queryByRole('textbox', { name: /^Title$/ })).toBeNull();
    expect(getByLabelText('Anchor ID')).toBeTruthy();
    expect(getByLabelText('Custom CSS Classes')).toBeTruthy();
  });

  it('edits custom CSS from Advanced tab and shows localized validation error', async () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.selectBlock(block.id);

    const { getByRole, getByLabelText } = render(PropertiesPanel, { props: { store } });
    await fireEvent.click(getByRole('tab', { name: 'Advanced' }));

    const customCss = getByLabelText('Custom CSS') as HTMLTextAreaElement;
    expect(customCss.value).toBe('');
    expect(customCss.getAttribute('aria-describedby')).toBe('block-custom-css-hint');
    expect(customCss.getAttribute('aria-invalid')).toBeNull();

    await fireEvent.input(customCss, {
      target: { value: 'color: #112233;\npadding-top: 1rem;' },
    });
    expect(store.selectedBlock?.customCss).toBe('color: #112233;\npadding-top: 1rem;');

    await fireEvent.input(customCss, { target: { value: 'position: fixed;' } });
    expect(store.applyTemplate(store.currentPage)).toBe(false);
    await tick();
    expect(getByRole('alert').textContent).toContain('Use only allowed CSS declarations');
    expect(customCss.getAttribute('aria-invalid')).toBe('true');

    await fireEvent.input(customCss, { target: { value: '   ' } });
    expect(store.selectedBlock?.customCss).toBeUndefined();
  });

  it('updates visibility and animation from Advanced tab', async () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.selectBlock(block.id);

    const { getByRole, getByLabelText } = render(PropertiesPanel, { props: { store } });
    await fireEvent.click(getByRole('tab', { name: 'Advanced' }));

    await fireEvent.click(getByLabelText('Hide on tablet'));
    expect(store.selectedBlock?.advanced?.visibility?.hideOnTablet).toBe(true);

    const animation = getByLabelText('Animation') as HTMLSelectElement;
    await fireEvent.change(animation, { target: { value: 'fade-in' } });
    expect(store.selectedBlock?.advanced?.animation).toBe('fade-in');
  });

  it('editing title updates block content in editorStore', async () => {
    const store = new EditorStore();
    store.addBlock('hero');
    const block = store.blocks[0]!;
    store.selectBlock(block.id);

    const { getByRole } = render(PropertiesPanel, { props: { store } });

    const titleInput = getByRole('textbox', { name: /^Title$/ });
    await fireEvent.input(titleInput, { target: { value: 'Updated Hero Title' } });

    expect(store.selectedBlock?.content.title).toBe('Updated Hero Title');
  });

  it('shows inline validation errors for the selected block', () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.selectBlock(block.id);
    store.validationIssues = [
      {
        code: 'invalid_scheme',
        path: 'blocks[0].content.ctaUrl',
        message: 'Invalid URL',
      },
    ];

    const { getByText, getByRole } = render(PropertiesPanel, { props: { store } });

    expect(getByText('Use a valid https:// URL.')).toBeTruthy();
    expect(getByText('1 field(s) need attention before saving')).toBeTruthy();
    expect(getByRole('textbox', { name: 'Button URL' }).getAttribute('aria-invalid')).toBe('true');
  });

  it('shows field errors for a nested selected block', () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    const button = store.addBlock('button', container.id);
    store.selectBlock(button.id);
    store.validationIssues = [
      {
        code: 'invalid_scheme',
        path: 'blocks[0].children[0].content.url',
        message: 'Invalid URL',
      },
    ];

    const { getByText, getByRole } = render(PropertiesPanel, { props: { store } });

    expect(getByText('Use a valid https:// URL.')).toBeTruthy();
    expect(getByRole('textbox', { name: 'URL' }).getAttribute('aria-invalid')).toBe('true');
  });

  it('renders schema-driven fields for FAQ and edits the section title', async () => {
    const store = new EditorStore();
    store.addBlock('faq');
    const block = store.blocks[0]!;
    store.selectBlock(block.id);

    const { getByRole, getByText } = render(PropertiesPanel, { props: { store } });

    const titleInput = getByRole('textbox', { name: /^Section Title$/ }) as HTMLInputElement;
    expect(titleInput.value).toBe('Frequently Asked Questions');

    await fireEvent.input(titleInput, { target: { value: 'New FAQ Title' } });
    expect(store.selectedBlock?.content.title).toBe('New FAQ Title');

    expect(getByText('Questions & Answers')).toBeTruthy();
  });

  it('edits hover state styles from the Style tab', async () => {
    const store = new EditorStore();
    const block = store.addBlock('hero');
    store.selectBlock(block.id);

    const { getByRole, getByText, queryByText, getByLabelText } = render(PropertiesPanel, {
      props: { store },
    });
    await fireEvent.click(getByRole('tab', { name: 'Style' }));
    await fireEvent.click(getByRole('button', { name: 'Hover' }));

    expect(queryByText('Padding')).toBeNull();
    expect(getByText(/Showing hover controls/)).toBeTruthy();

    const radius = getByLabelText('Border radius') as HTMLInputElement;
    await fireEvent.change(radius, { target: { value: '10px' } });

    expect(store.selectedBlock?.styles?.hover?.borderRadius).toBe('10px');
    expect(store.selectedBlock?.styles?.borderRadius).toBeUndefined();
  });

  it('edits CSS transitions in base style and hides them in hover mode', async () => {
    const store = new EditorStore();
    const block = store.addBlock('heading');
    store.selectBlock(block.id);

    const { getByRole, getByLabelText, queryByLabelText } = render(PropertiesPanel, {
      props: { store },
    });
    await fireEvent.click(getByRole('tab', { name: 'Style' }));

    const duration = getByLabelText('Duration (ms)') as HTMLInputElement;
    await fireEvent.change(duration, { target: { value: '300' } });
    await tick();
    const easing = getByLabelText('Easing') as HTMLSelectElement;
    await fireEvent.change(easing, { target: { value: 'linear' } });
    await tick();
    const delay = getByLabelText('Delay (ms)') as HTMLInputElement;
    await fireEvent.change(delay, { target: { value: '50' } });

    expect(store.selectedBlock?.styles?.transition).toEqual({
      duration: 300,
      easing: 'linear',
      delay: 50,
    });

    await fireEvent.click(getByRole('button', { name: 'Hover' }));
    expect(queryByLabelText('Duration (ms)')).toBeNull();

    await fireEvent.click(getByRole('button', { name: 'Normal' }));
    await fireEvent.click(getByRole('button', { name: 'Remove transition' }));
    expect(store.selectedBlock?.styles?.transition).toBeUndefined();
  });

  it('edits responsive hover overrides for the active device', async () => {
    const store = new EditorStore();
    const block = store.addBlock('heading');
    store.selectBlock(block.id);
    store.setDevice('tablet');

    const { getByRole, getByLabelText } = render(PropertiesPanel, { props: { store } });
    await fireEvent.click(getByRole('tab', { name: 'Style' }));
    await fireEvent.click(getByRole('button', { name: 'Hover' }));

    const opacity = getByLabelText('Opacity') as HTMLInputElement;
    await fireEvent.change(opacity, { target: { value: '0.6' } });

    expect(store.selectedBlock?.responsive?.tablet?.hover?.opacity).toBe(0.6);
    expect(store.selectedBlock?.styles?.hover).toBeUndefined();

    store.setDevice('desktop');
    await tick();
    expect((getByLabelText('Opacity') as HTMLInputElement).value).toBe('1');
  });
});

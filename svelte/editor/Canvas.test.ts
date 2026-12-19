// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Canvas from './Canvas.svelte';
import type { Block } from '../../core/types/block';

describe('svelte/editor/Canvas', () => {
  it('renders canvas with a block and displays the hero block content', () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-1',
        type: 'hero',
        content: { title: 'Welcome Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks });

    const title = screen.getByText('Welcome Hero');
    expect(title.textContent).toBe('Welcome Hero');

    const heroSection = document.getElementById('b-hero-1');
    expect(heroSection).not.toBeNull();
  });

  it('selects a block from its accessible button', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-2',
        type: 'hero',
        content: { title: 'Selectable Hero' },
        styles: {},
        advanced: {},
      },
    ];
    const onselect = vi.fn();

    render(Canvas, { blocks: testBlocks, onselect });

    const button = screen.getByRole('button', { name: 'Select Hero block' });
    await fireEvent.click(button);

    expect(onselect).toHaveBeenCalledWith('b-hero-2');
  });

  it('marks the selected block button as pressed', () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-3',
        type: 'hero',
        content: { title: 'Selected Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks, selectedId: 'b-hero-3' });

    const button = screen.getByRole('button', { name: 'Select Hero block' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('renders empty canvas starter cards and inserts blocks, layouts and templates', async () => {
    const oninsert = vi.fn();
    const oninsertpreset = vi.fn();
    const onopentemplates = vi.fn();
    const onquickinsert = vi.fn();
    render(Canvas, { blocks: [], oninsert, oninsertpreset, onopentemplates, onquickinsert });

    expect(screen.getByText('Start designing')).toBeTruthy();
    expect(screen.getByText('Or start with')).toBeTruthy();
    const emptyMsg = screen.getByText(/Add a container, choose a layout/i);
    expect(emptyMsg.textContent).toContain(
      'Add a container, choose a layout, or start from a ready-made template.',
    );

    await fireEvent.click(screen.getByRole('button', { name: 'Add container' }));
    expect(oninsert).toHaveBeenNthCalledWith(1, 'container', null, 0);

    await fireEvent.click(screen.getByRole('button', { name: /Add widget/i }));
    expect(onquickinsert).toHaveBeenCalledTimes(1);

    await fireEvent.click(screen.getByRole('button', { name: /2 columns/i }));
    expect(oninsertpreset).toHaveBeenCalledWith([50, 50]);

    await fireEvent.click(screen.getByRole('button', { name: /Hero section/i }));
    expect(oninsert).toHaveBeenNthCalledWith(2, 'hero', null, 0);

    await fireEvent.click(
      screen.getByRole('button', { name: /Templates.*Browse or import templates/i }),
    );
    expect(onopentemplates).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Import template' })).toBeNull();
  });

  it('renders only placeholder copy in preview mode when the canvas is empty', () => {
    render(Canvas, { blocks: [], preview: true });

    expect(screen.getByText(/Add a container, choose a layout/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add container' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Add widget/i })).toBeNull();
  });

  it('opens the block context menu on right click and runs actions', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-4',
        type: 'hero',
        content: { title: 'Context Hero' },
        styles: {},
        advanced: {},
      },
    ];
    const onselect = vi.fn();
    const onremove = vi.fn();

    render(Canvas, { blocks: testBlocks, onselect, onremove, onduplicate: vi.fn() });

    const block = document.querySelector('.builder-block-hero') as HTMLElement;
    await fireEvent.contextMenu(block, { clientX: 48, clientY: 64 });

    expect(onselect).toHaveBeenCalledWith('b-hero-4');
    const menu = await screen.findByRole('menu', { name: 'Actions for Hero' });
    expect(menu).toBeTruthy();

    await fireEvent.click(screen.getByRole('menuitem', { name: 'Delete Hero block' }));
    expect(onremove).toHaveBeenCalledWith('b-hero-4');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens the context menu from the toolbar actions button', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-5',
        type: 'hero',
        content: { title: 'Menu Button Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks, selectedId: 'b-hero-5', onduplicate: vi.fn() });

    const trigger = screen.getByRole('button', { name: 'More actions for Hero' });
    await fireEvent.click(trigger);
    expect(await screen.findByRole('menu', { name: 'Actions for Hero' })).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('shows a drag handle and edits inline from the toolbar edit button', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-heading-1',
        type: 'heading',
        content: { text: 'Editable heading', headingLevel: 2 },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, {
      blocks: testBlocks,
      selectedId: 'b-heading-1',
      onupdatecontent: vi.fn(),
    });

    expect(screen.getByRole('button', { name: 'Drag Heading block' })).toBeTruthy();
    const editButton = screen.getByRole('button', { name: 'Edit Heading block' });
    await fireEvent.click(editButton);

    expect(await screen.findByRole('textbox', { name: 'Edit Heading text' })).toBeTruthy();
  });

  it('keeps only one block context menu open at a time', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-6',
        type: 'hero',
        content: { title: 'First Hero' },
        styles: {},
        advanced: {},
      },
      {
        id: 'b-hero-7',
        type: 'hero',
        content: { title: 'Second Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks, onduplicate: vi.fn() });
    const blocks = document.querySelectorAll<HTMLElement>('.builder-block-hero');

    await fireEvent.contextMenu(blocks[0]!, { clientX: 10, clientY: 10 });
    expect(await screen.findByRole('menu')).toBeTruthy();

    await fireEvent.contextMenu(blocks[1]!, { clientX: 20, clientY: 20 });
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('renders nested container children directly inside the published container wrapper', () => {
    const testBlocks: Block[] = [
      {
        id: 'b-container-1',
        type: 'container',
        content: { direction: 'column' },
        styles: {},
        advanced: {},
        children: [
          {
            id: 'b-heading-nested',
            type: 'heading',
            content: { text: 'Nested heading', headingLevel: 2 },
            styles: {},
            advanced: {},
          },
        ],
      },
    ];

    render(Canvas, { blocks: testBlocks, selectedId: 'b-heading-nested' });

    const container = document.querySelector('.builder-block-container');
    const content = container?.querySelector(':scope > .block-content--container');
    const surface = content?.querySelector(':scope > .sb-container');
    const inner = surface?.querySelector(':scope > .sb-container-inner.nested-flow');
    const nestedBlock = inner?.querySelector(':scope > .builder-block-heading');

    expect(container).toBeTruthy();
    expect(content).toBeTruthy();
    expect(surface).toBeTruthy();
    expect(inner).toBeTruthy();
    expect(nestedBlock).toBeTruthy();
    expect(nestedBlock?.classList.contains('is-selected')).toBe(true);
    expect(inner?.querySelector('.container-empty')).toBeNull();
  });

  it('does not open the context menu in preview mode', async () => {
    const testBlocks: Block[] = [
      {
        id: 'b-hero-8',
        type: 'hero',
        content: { title: 'Preview Hero' },
        styles: {},
        advanced: {},
      },
    ];

    render(Canvas, { blocks: testBlocks, preview: true });
    const block = document.querySelector('.builder-block-hero') as HTMLElement;
    await fireEvent.contextMenu(block, { clientX: 10, clientY: 10 });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

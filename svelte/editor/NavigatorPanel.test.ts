// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import NavigatorPanel from './NavigatorPanel.svelte';
import { EditorStore } from '../stores/editorStore.svelte';

describe('NavigatorPanel', () => {
  it('renders a nested tree and collapses containers', async () => {
    const store = new EditorStore();
    const container = store.addBlock('container');
    store.addBlock('hero', container.id);
    store.addBlock('text');

    const { getByRole, queryByRole } = render(NavigatorPanel, { props: { store } });

    expect(getByRole('button', { name: 'Container' })).toBeTruthy();
    expect(getByRole('button', { name: 'Hero' })).toBeTruthy();
    expect(getByRole('button', { name: 'Text' })).toBeTruthy();

    await fireEvent.click(getByRole('button', { name: 'Collapse Container' }));
    expect(queryByRole('button', { name: 'Hero' })).toBeNull();
    expect(getByRole('button', { name: 'Expand Container' })).toBeTruthy();
  });

  it('can hide its own header when embedded in the floating structure panel', () => {
    const store = new EditorStore();
    store.addBlock('hero');

    const { queryByRole } = render(NavigatorPanel, { props: { store, showHeader: false } });
    expect(queryByRole('heading', { name: 'Navigator' })).toBeNull();
    expect(queryByRole('button', { name: 'Hero' })).toBeTruthy();
  });

  it('selects blocks and runs duplicate/delete from the selected actions', async () => {
    const store = new EditorStore();
    const hero = store.addBlock('hero');

    const { getByRole, getByLabelText } = render(NavigatorPanel, { props: { store } });

    await fireEvent.click(getByRole('button', { name: 'Hero' }));
    expect(store.selectedBlockId).toBe(hero.id);

    await fireEvent.click(getByLabelText('Duplicate Hero block'));
    expect(store.blocks.filter((block) => block.type === 'hero')).toHaveLength(2);

    await fireEvent.click(getByLabelText('Delete Hero block'));
    expect(store.blocks).toHaveLength(1);
  });
});

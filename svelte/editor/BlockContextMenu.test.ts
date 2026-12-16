// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import BlockContextMenu from './BlockContextMenu.svelte';

function baseActions() {
  return {
    oneditinline: vi.fn(),
    oninsertbefore: vi.fn(),
    oninsertafter: vi.fn(),
    onmoveup: vi.fn(),
    onmovedown: vi.fn(),
    onduplicate: vi.fn(),
    onremove: vi.fn(),
    onclose: vi.fn(),
  };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('svelte/editor/BlockContextMenu', () => {
  it('renders grouped block actions with disabled unavailable moves', () => {
    const actions = baseActions();
    render(BlockContextMenu, {
      props: {
        x: 20,
        y: 30,
        label: 'Hero',
        inlineEditable: true,
        canEditInline: true,
        canMoveUp: false,
        canMoveDown: true,
        ...actions,
      },
    });

    expect(document.querySelector('[role="menu"]')?.getAttribute('aria-label')).toBe(
      'Actions for Hero',
    );
    expect(document.querySelectorAll('[role="menuitem"]').length).toBe(7);
    expect(document.querySelectorAll('[role="separator"]').length).toBe(3);
    expect(
      (document.querySelector('[role="menuitem"]') as HTMLButtonElement | null)?.textContent,
    ).toContain('Edit Hero text');

    const moveUp = document.querySelector(
      '[role="menuitem"]:nth-of-type(4)',
    ) as HTMLButtonElement | null;
    const moveDown = document.querySelector(
      '[role="menuitem"]:nth-of-type(5)',
    ) as HTMLButtonElement | null;
    expect(moveUp?.disabled).toBe(true);
    expect(moveDown?.disabled).toBe(false);
  });

  it('runs an action and closes the menu', async () => {
    const actions = baseActions();
    render(BlockContextMenu, {
      props: { x: 20, y: 30, label: 'Hero', ...actions },
    });

    const duplicate = document.querySelector(
      '[role="menuitem"]:nth-of-type(5)',
    ) as HTMLButtonElement | null;
    expect(duplicate?.textContent).toContain('Duplicate Hero block');
    await fireEvent.click(duplicate!);

    expect(actions.onduplicate).toHaveBeenCalledTimes(1);
    expect(actions.onclose).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard navigation, Escape and focus restoration', async () => {
    const actions = baseActions();
    const trigger = document.createElement('button');
    trigger.textContent = 'Trigger';
    document.body.appendChild(trigger);
    trigger.focus();

    render(BlockContextMenu, {
      props: { x: 20, y: 30, label: 'Hero', ...actions },
    });

    const items = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    expect(document.activeElement).toBe(items[0]);

    await fireEvent.keyDown(items[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);

    await fireEvent.keyDown(items[1]!, { key: 'End' });
    expect(document.activeElement).toBe(items[items.length - 1]);

    await fireEvent.keyDown(items[items.length - 1]!, { key: 'Escape' });
    expect(actions.onclose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);
  });

  it('offers an add new container action when provided', async () => {
    const actions = baseActions();
    const onaddcontainer = vi.fn();
    render(BlockContextMenu, {
      props: { x: 20, y: 30, label: 'Container', ...actions, onaddcontainer },
    });

    const addContainer = Array.from(
      document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    ).find((item) => item.textContent?.includes('Add new container'));
    expect(addContainer).toBeTruthy();
    await fireEvent.click(addContainer!);
    expect(onaddcontainer).toHaveBeenCalledTimes(1);
    expect(actions.onclose).toHaveBeenCalledTimes(1);
  });

  it('closes when clicking outside the menu', async () => {
    const actions = baseActions();
    render(BlockContextMenu, {
      props: { x: 20, y: 30, label: 'Hero', ...actions },
    });

    await fireEvent.click(document.body);
    expect(actions.onclose).toHaveBeenCalledTimes(1);
  });
});

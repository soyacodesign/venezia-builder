// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import InlineEditor from './InlineEditor.svelte';
import type { Block } from '../../core/types/block';

describe('InlineEditor', () => {
  it('edits heading text and finishes with Enter', async () => {
    const onchange = vi.fn();
    const onfinish = vi.fn();
    const block: Block = {
      id: 'heading_1',
      type: 'heading',
      content: { text: 'Old heading', headingLevel: 2, align: 'left' },
    };

    const { getByRole } = render(InlineEditor, { props: { block, onchange, onfinish } });
    const input = getByRole('textbox', { name: 'Edit Heading text' });
    await fireEvent.input(input, { target: { value: 'New heading' } });
    expect(onchange).toHaveBeenCalledWith({ text: 'New heading' });

    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onfinish).toHaveBeenCalled();
  });

  it('edits button labels and text content', async () => {
    const buttonChange = vi.fn();
    const buttonBlock: Block = {
      id: 'button_1',
      type: 'button',
      content: { label: 'Go', url: 'https://example.com' },
    };
    const buttonView = render(InlineEditor, {
      props: { block: buttonBlock, onchange: buttonChange, onfinish: vi.fn() },
    });
    const buttonInput = buttonView.getByRole('textbox', { name: 'Edit Button text' });
    await fireEvent.input(buttonInput, { target: { value: 'Start' } });
    expect(buttonChange).toHaveBeenCalledWith({ label: 'Start' });

    const textChange = vi.fn();
    const textBlock: Block = { id: 'text_1', type: 'text', content: { text: 'Copy' } };
    const textView = render(InlineEditor, {
      props: { block: textBlock, onchange: textChange, onfinish: vi.fn() },
    });
    const textInput = textView.getByRole('textbox', { name: 'Edit Text text' });
    await fireEvent.input(textInput, { target: { value: 'New copy' } });
    expect(textChange).toHaveBeenCalledWith({ text: 'New copy' });
  });
});

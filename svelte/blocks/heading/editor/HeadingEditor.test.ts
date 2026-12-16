// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import HeadingEditor from './HeadingEditor.svelte';

describe('HeadingEditor', () => {
  it('renders Elementor-like heading fields and emits changes', async () => {
    const onchange = vi.fn();
    const { getByLabelText, getByRole, getByText } = render(HeadingEditor, {
      props: {
        content: { text: 'Hello', headingLevel: 2, align: 'left' },
        onchange,
      },
    });

    expect(
      getByText(
        'Accessible structure matters. Choose the heading level that matches the page outline.',
      ),
    ).toBeTruthy();
    const title = getByLabelText('Title') as HTMLTextAreaElement;
    expect(title.value).toBe('Hello');
    expect((getByLabelText('HTML tag') as HTMLSelectElement).value).toBe('2');
    expect((getByLabelText('Link') as HTMLInputElement).value).toBe('');

    await fireEvent.input(title, { target: { value: 'New title' } });
    expect(onchange).toHaveBeenCalledWith({ text: 'New title' });

    await fireEvent.input(getByLabelText('Link'), {
      target: { value: 'https://example.com/learn' },
    });
    expect(onchange).toHaveBeenCalledWith({ link: 'https://example.com/learn' });

    await fireEvent.change(getByLabelText('HTML tag'), { target: { value: '3' } });
    expect(onchange).toHaveBeenCalledWith({ headingLevel: 3 });

    await fireEvent.change(getByLabelText('Align'), { target: { value: 'center' } });
    expect(onchange).toHaveBeenCalledWith({ align: 'center' });

    expect(getByRole('note')).toBeTruthy();
  });

  it('shows field errors for invalid title and link', () => {
    const { getByLabelText, getByText } = render(HeadingEditor, {
      props: {
        content: { text: 'Hello' },
        onchange: vi.fn(),
        errors: new Map([
          ['text', 'Invalid title'],
          ['link', 'Use a valid https:// URL.'],
        ]),
      },
    });

    expect(getByText('Invalid title')).toBeTruthy();
    expect(getByText('Use a valid https:// URL.')).toBeTruthy();
    expect(getByLabelText('Link').getAttribute('aria-invalid')).toBe('true');
  });
});

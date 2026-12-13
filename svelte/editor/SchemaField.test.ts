// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SchemaField from './SchemaField.svelte';
import { setLocale } from '../i18n';
import type { PropertySchema } from '../../core/types/schema';

const textProperty: PropertySchema = {
  name: 'title',
  label: 'Title',
  type: 'text',
  defaultValue: 'Hello',
};

describe('svelte/editor/SchemaField', () => {
  afterEach(() => {
    setLocale('en');
  });

  it('renders a text field and emits changes', async () => {
    const onchange = vi.fn();
    const { getByLabelText } = render(SchemaField, {
      props: { property: textProperty, value: 'Hello', onchange },
    });

    const input = getByLabelText('Title') as HTMLInputElement;
    expect(input.value).toBe('Hello');

    await fireEvent.input(input, { target: { value: 'Updated' } });
    expect(onchange).toHaveBeenCalledWith('Updated');
  });

  it('renders a boolean field', async () => {
    const onchange = vi.fn();
    const property: PropertySchema = {
      name: 'required',
      label: 'Required',
      type: 'boolean',
      defaultValue: false,
    };
    const { getByLabelText } = render(SchemaField, {
      props: { property, value: true, onchange },
    });

    const checkbox = getByLabelText('Required') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    await fireEvent.change(checkbox, { target: { checked: false } });
    expect(onchange).toHaveBeenCalledWith(false);
  });

  it('translates the schema label into the active locale', () => {
    setLocale('es');
    const { getByLabelText } = render(SchemaField, {
      props: { property: textProperty, value: 'Hola', onchange: vi.fn() },
    });

    expect(getByLabelText('Título')).toBeTruthy();
  });

  it('renders an inline error and marks the input invalid', () => {
    const { getByLabelText, getByText } = render(SchemaField, {
      props: {
        property: textProperty,
        value: '',
        onchange: vi.fn(),
        error: 'Use a valid https:// URL.',
      },
    });

    expect(getByText('Use a valid https:// URL.')).toBeTruthy();
    expect(getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
  });

  it('preserves image metadata when the URL changes', async () => {
    const onchange = vi.fn();
    const property: PropertySchema = {
      name: 'image',
      label: 'Image',
      type: 'image',
      defaultValue: null,
    };
    const { getByLabelText } = render(SchemaField, {
      props: {
        property,
        value: { src: 'https://example.com/a.jpg', alt: 'Gym', width: 800, height: 600 },
        onchange,
      },
    });

    await fireEvent.input(getByLabelText('URL'), {
      target: { value: 'https://example.com/b.jpg' },
    });

    expect(onchange).toHaveBeenCalledWith({
      src: 'https://example.com/b.jpg',
      alt: 'Gym',
      width: 800,
      height: 600,
    });
  });

  it('flattens a rich text object for plain-text editing', async () => {
    const onchange = vi.fn();
    const property: PropertySchema = {
      name: 'answer',
      label: 'Answer',
      type: 'richtext',
      defaultValue: null,
    };
    const { getByLabelText } = render(SchemaField, {
      props: {
        property,
        value: { type: 'paragraph', children: [{ text: 'Original answer' }] },
        onchange,
      },
    });

    const textarea = getByLabelText('Answer') as HTMLTextAreaElement;
    expect(textarea.value).toBe('Original answer');

    await fireEvent.input(textarea, { target: { value: 'New answer' } });
    expect(onchange).toHaveBeenCalledWith('New answer');
  });
});

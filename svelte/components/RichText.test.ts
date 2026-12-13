import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import RichText from './RichText.svelte';
import type { RichTextDocument } from '../../core/types/richtext';

describe('svelte/components/RichText (SSR)', () => {
  it('renders string fallback inside paragraph', () => {
    const result = render(RichText, {
      props: {
        content: 'Simple plain text paragraph',
      },
    });

    expect(result.body).toContain('<p>Simple plain text paragraph</p>');
    expect(result.body).not.toContain('<script');
    expect(result.body).not.toMatch(/\son[a-z]+\s*=/i);
  });

  it('renders structured AST with headings, lists, bold, italic and links without {@html}', () => {
    const doc: RichTextDocument = [
      {
        type: 'heading',
        level: 3,
        children: [{ text: 'Frequently Asked Question', bold: true }],
      },
      {
        type: 'paragraph',
        children: [
          { text: 'Here is ' },
          { text: 'bold and italic text', bold: true, italic: true },
          { text: ' and a ' },
          {
            type: 'link',
            href: 'https://example.com/terms',
            children: [{ text: 'helpful link' }],
          },
        ],
      },
      {
        type: 'list',
        ordered: false,
        items: [
          {
            type: 'list-item',
            children: [{ text: 'First item', italic: true }],
          },
          {
            type: 'list-item',
            children: [{ text: 'Second item' }],
          },
        ],
      },
    ];

    const result = render(RichText, {
      props: {
        content: doc,
        class: 'custom-richtext',
      },
    });

    const body = result.body;
    expect(body).toContain('custom-richtext');
    expect(body).toMatch(
      /<h3[^>]*>[\s\S]*<strong>Frequently Asked Question<\/strong>[\s\S]*<\/h3>/,
    );
    expect(body).toContain('<strong><em>bold and italic text</em></strong>');
    expect(body).toContain('href="https://example.com/terms"');
    expect(body).toContain('helpful link');
    expect(body).toContain('<ul>');
    expect(body).toContain('<li>');
    expect(body).toContain('<em>First item</em>');
    expect(body).toContain('Second item');
    expect(body).not.toContain('<h1');
    expect(body).not.toContain('{@html');
    expect(body).not.toMatch(/\son[a-z]+\s*=/i);
  });
});

// core/types/richtext.ts

export interface RichTextSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export interface RichTextLink {
  type: 'link';
  href: string; // validada https/mailto/tel/# (I9)
  children: RichTextSpan[];
}

export type RichTextInlineNode = RichTextSpan | RichTextLink;

export interface RichTextParagraph {
  type: 'paragraph';
  children: RichTextInlineNode[];
}

export interface RichTextHeading {
  type: 'heading';
  level: 2 | 3 | 4 | 5 | 6; // h1 reservado para Hero (gate 0 KB JS)
  children: RichTextInlineNode[];
}

export interface RichTextListItem {
  type: 'list-item';
  children: RichTextInlineNode[];
}

export interface RichTextList {
  type: 'list';
  ordered?: boolean;
  items: RichTextListItem[];
}

export type RichTextBlockNode = RichTextParagraph | RichTextHeading | RichTextList;

export type RichTextDocument = RichTextBlockNode[];

// svelte/preview/previewDocument.ts
//
// Client-side self-contained HTML document for the sandboxed editor preview.
// It mounts the same block renderers used by the editor and reuses the publish
// CSS assembly, keeping the iframe isolated from the editor document.
import { mount, unmount } from 'svelte';
import type { SavedPage } from '../../core/types/page';
import type { SiteTheme } from '../../core/theme/siteTheme';
import { compilePublishedCss } from '../publish/pageCss';
import PreviewBody from './PreviewBody.svelte';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeInlineStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

export function buildPreviewDocument(
  page: SavedPage,
  bodyHtml: string,
  css?: string,
  siteTheme: SiteTheme | null = null,
): string {
  const lang = escapeHtml(page.seo.language ?? 'en');
  const title = escapeHtml(page.seo.title || 'Published Page');
  const resolvedCss = css ?? compilePublishedCss(page, page.globalSettings, undefined, siteTheme);
  const safeCss = escapeInlineStyle(resolvedCss);
  return [
    '<!doctype html>',
    `<html lang="${lang}">`,
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${title}</title>`,
    `<style>${safeCss}</style>`,
    '<style>html{scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar{width:0;height:0;display:none}</style>',
    '</head>',
    `<body><main>${bodyHtml}</main></body>`,
    '</html>',
  ].join('');
}

export function renderPreviewDocument(page: SavedPage, siteTheme: SiteTheme | null = null): string {
  if (typeof document === 'undefined') return '';
  const target = document.createElement('div');
  const component = mount(PreviewBody, { target, props: { blocks: page.blocks } });
  let bodyHtml: string;
  try {
    bodyHtml = target.innerHTML;
  } finally {
    void unmount(component);
  }
  return buildPreviewDocument(page, bodyHtml, undefined, siteTheme);
}

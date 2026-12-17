# Publishing Pipeline & 0 KB JS Gate

This document describes the static publication flow and the automated gate that
enforces the zero-JavaScript guarantee for the generated fixture.

## 1. Publication flow

The publish flow turns a `ValidatedPage` into standalone HTML + CSS:

1. **Validation:** `validatePage()` is the only producer of `ValidatedPage`.
2. **SSR rendering:** `render()` from `svelte/server` renders each block; Svelte hydration markers are stripped.
3. **CSS aggregation:**
   - `:root` variables from `compileGlobalCss()`, with unreferenced global
  color/font tokens pruned by `compilePublishedCss()` (tokens used by blocks,
  the global background or typography presets are kept).
   - Plain block styles from `svelte/blocks/shared.styles.css` and
     `svelte/blocks/<type>/<type>.styles.css`.
   - `.sb-<id>` overrides from `compileBlockCss()`.
   - `getPageBlockCss(page)` returns shared + per-block CSS, so
     `renderPublishedPage(page, settings)` works without reading files. Pass a
     third argument only to override that CSS.
4. **Anchors:** a block with `advanced.anchorId` is wrapped with that id.
5. **SEO:** the title is escaped and `page.seo.jsonLd` is serialized into
   `<script type="application/ld+json">` with `<` escaped as `\u003c`.

`EditorStore.publish()` runs `extractSeo()` and stores the result in
`page.seo` before persisting. `renderPublishedPage` emits the SEO `<head>`:
description, Open Graph, canonical and `lang`, plus the JSON-LD blocks already
present in `page.seo.jsonLd`.

Renderer consumers can import the publish helpers from
`venezia-builder/renderer`; the editor entry does not include them.

## 2. The 0 KB gate (`scripts/check-output.mjs`)

The gate audits `examples/published-output/`:

- **Zero JavaScript files:** fails on any `.js`, `.mjs` or `.cjs` file.
- **No client JavaScript in HTML:** fails on `<script src>` or any script type other than `application/ld+json`.
- **No inline handlers:** rejects `on*=` attributes.
- **URL safety:** rejects `javascript:`, `data:` and `vbscript:` in `href`/`src`/`action`.
- **Heading hierarchy:** exactly one `<h1>` and no skipped levels in the fixture.
- **JSON-LD:** parseable and with `@type`.
- **CSS budget:** ≤10 KB gzip and ≤14 KB raw; balanced braces; every `sb-*` class in HTML has a CSS rule; no undefined `var(--sb-*)` without fallback.

## 3. Scope

The 0 KB guarantee applies to the published static output. The editor is an
application and ships JavaScript. The publish gate validates the generated
fixture, and the dogfood job renders all four starter templates and runs axe
against them.

# Site Theme & Pack Contract

A **SiteTheme** is a versioned theme/pack layer supplied by the consumer or a
private pack (for example a product-specific pack). It is **not stored in `SavedPage`**; it
is passed to render, preview and editor APIs and layered over page settings.

Precedence:

```
core defaults < SavedPage.globalSettings < SiteTheme < Block styles / custom CSS
```

So the theme wins over page global settings for the fields it declares; fields
it does not declare are inherited from the page; block-level styles and
`Block.customCss` stay highest.

## Shape (`version: 1`)

```ts
import { parseSiteTheme, renderPublishedPage } from 'venezia-builder/renderer';

const theme = parseSiteTheme({
  version: 1,
  id: 'acme',
  name: 'Acme theme',
  colors: {
    primary: '#e11d48',
    secondary: '#475569',
    background: '#ffffff',
    text: '#0f172a',
    surface: '#f8fafc',
  },
  fonts: {
    heading: { family: 'Archivo Black', fallback: 'sans-serif', weights: [700] },
    body: { family: 'Manrope', fallback: 'sans-serif', weights: [400, 600] },
  },
  semantic: {
    bg: { source: 'global', tokenId: 'background' },
    accent: { source: 'global', tokenId: 'primary' },
  },
  borderRadius: '0.5rem',
  background: { color: { source: 'global', tokenId: 'background' } },
  buttons: {
    color: { source: 'custom', value: '#ffffff' },
    backgroundColor: { source: 'global', tokenId: 'primary' },
  },
  dark: {
    mode: 'media', // or 'attribute' -> :root[data-theme="dark"]
    colors: { background: '#0b1120', text: '#f8fafc', primary: '#fb7185' },
    semantic: { bg: { source: 'global', tokenId: 'background' } },
  },
  css: '.sb-hero-title { letter-spacing: 0.01em; }',
});

const { html, css } = renderPublishedPage(page, page.globalSettings, undefined, theme);
```

Fields:

- `version`: `1` (required); `id` matching `^[a-z][a-z0-9_-]{0,63}$`; optional `name`.
- `colors`: `Record<CssIdentifier, CssColor>` of literal CSS colors
  (`#hex`, `rgb()`, `hsl()`; no `var()`). Overrides/adds `--sb-c-*` tokens.
- `fonts`: `Record<CssIdentifier, { family, fallback, weights? }>` → `--sb-f-*`.
- `semantic`: subset of `bg | surface | text | muted | border | accent | on-accent`,
  each a `TokenOrValue<CssColor>` → `--sb-color-*`. References to unknown color
  tokens fail closed at compile time (`SiteThemeError`).
- `borderRadius` (`CssLength`), `background` (`GlobalBackground`), `buttons`
  (`GlobalButtonStyles`) — override the matching `GlobalSettings` layer.
- `dark`: `{ mode?: 'media' | 'attribute', colors?, semantic? }`.
- `css`: theme/pack CSS string (trusted code, max 200,000 characters).

Validation is fail-closed through `parseSiteTheme()`: unknown fields, invalid
ids/colors/fonts/lengths/tokens or non-string CSS throw `SiteThemeError`
(`invalid_theme`).

## Semantic tokens and dark mode (CSS-only)

When a theme is present, `compileSiteThemeCss()` emits:

```css
:root {
  --sb-color-bg: var(--sb-c-background, #ffffff);
  --sb-color-surface: var(--sb-c-surface, var(--sb-c-background, #ffffff));
  --sb-color-text: var(--sb-c-text, #0f172a);
  --sb-color-muted: var(--sb-c-secondary, #475569);
  --sb-color-border: var(--sb-c-border, #e5e7eb);
  --sb-color-accent: var(--sb-c-primary, #2563eb);
  --sb-color-on-accent: var(--sb-c-on-accent, #ffffff);
  color-scheme: light dark;
}

@media (prefers-color-scheme: dark) {
  :root {
    --sb-c-background: #0b1120;
    --sb-c-text: #f8fafc;
    /* dark.semantic overrides too */
  }
}
```

- Built-in blocks already consume `--sb-c-*`; overriding primitives in `colors`
  and `dark.colors` themes the whole site with 0 KB JS.
- `--sb-color-*` gives packs and custom blocks stable semantic names.
- `dark.mode: 'media'` follows the OS (`prefers-color-scheme`, automatic).
- `dark.mode: 'attribute'` emits `:root[data-theme="dark"]` rules; the host sets
  `data-theme="dark"` on `<html>` (for example from a theme toggle). In the
  scoped editor canvas the rule also matches `:root[data-theme="dark"]
  .canvas-container` (and `.canvas-container[data-theme="dark"]`), so the live
  canvas mirrors the published dark state.
- `theme.css` is appended after the compiled theme variables and before block
  styles/overrides.
- **Live editor canvas isolation:** `EditorStore.previewCss` calls
  `compileGlobalCss(settings, { scopeSelector: '.canvas-container' })` and
  `compileSiteThemeCss(settings, theme, { scopeSelector: '.canvas-container' })`
  (plus extension block CSS wrapped in `@scope (.canvas-container)`). Theme
  variables, `body`/heading rules and pack CSS therefore apply only inside the
  page canvas; editor panels/buttons keep their own light chrome. The isolated
  Preview iframe and published output still receive the unscoped full-document
  CSS. If the theme's dark mode is active, the canvas previews it (dark page
  inside the light editor chrome); pack CSS selectors targeting ancestors such
  as `body`/`:root` only apply in Preview/published, not in the live canvas.

## Integration points

```ts
// Publish / SSR (venezia-builder/renderer)
renderPublishedPage(page, settings, blockCss?, siteTheme?);
compilePublishedCss(page, settings, blockCss?, siteTheme?);

// Editor (venezia-builder / venezia-builder/editor)
<EditorApp adapter={adapter} siteTheme={theme} />
<PagePreview page={page} siteTheme={theme} />
store.setSiteTheme(theme); // or null to clear
store.effectiveSettings;   // GlobalSettings with the theme applied
```

`TemplateGallery` also accepts `siteTheme` (for embedded use). Preview
documents (`buildPreviewDocument` / `renderPreviewDocument`) accept
`siteTheme`. The saved page is never mutated by the theme.

## Trust boundary and budgets

- `theme.css` and the pack code are **trusted application code**, not end-user
  content; they are not passed through the `Block.customCss` validator. The
  pack is responsible for keeping 0 KB JS, accessibility and performance.
- Theme CSS is included in the published `styles.css` and counts toward the
  existing CSS budgets (gzip ≤ 10 KB, raw ≤ 14 KB in the core fixture).
- Without a `siteTheme`, output is byte-identical to previous versions.
- Packs live outside the MIT core; the core contains no product-specific theme.

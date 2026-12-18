# Limits and Responsibilities

This document states the boundaries of what Venezia Builder does and does not guarantee. It is part of the
public contract: read it before shipping a page built with the library.

## Forms (`lead_form`)

- The builder **only renders** a native `<form method="POST" action="...">` with no JavaScript. It does
  **not** process the submission, does **not** store leads, does **not** execute validation logic and does
  **not** guarantee that the endpoint works.
- `action` must be an `https:` URL. The **consumer owns the receiving backend** and is responsible for:
  CSRF protection, anti-spam, rate limiting, input validation, storage and any data-protection obligation
  (for example GDPR/CCPA notices and lawful basis).
- Conditional fields are intentionally **not supported** without JavaScript. Use multi-step forms as
  separate pages if you need branching.

## Accessibility

- The editor enforces **structural** rules: exactly one `<h1>` per page, no skipped heading levels, semantic
  landmarks, and contrast guidance in the colour controls.
- This is an **assistant, not a certification**. Automated checks detect only a fraction of real
  accessibility problems. Conformance with WCAG (or any legal requirement) always requires human review,
  including testing with assistive technology.

## Structured data (JSON-LD)

- `FAQPage`, `ExerciseGym`/`HealthClub` and `OpeningHoursSpecification` nodes are generated and validated.
- **Rich results are not guaranteed.** Search engines decide whether to render them, and their requirements
  change without notice. Treat the emitted JSON-LD as a correct input, not as a promise of appearance.

## Performance budget

- "0 KB JS / ≤10 KB CSS" applies to the **published static core** produced by the publish flow
  (`scripts/publish.mjs`), which is static HTML plus CSS. Optional consumer-declared
  **islands** (analytics, pixels, consent) are opt-in through an explicit allowlist, marked
  with `data-venezia-island`, and budgeted separately (≤ 8 KB gzip per inline island,
  ≤ 16 KB gzip total inline; the strict 0 KB gate remains the default without `--islands`).
  Islands are not editable page content, are not loaded automatically by the core, and
  external islands are not bundled by Venezia. Consumers own consent/legal requirements,
  CSP and third-party behavior; `consent` in a declaration is metadata only.
- The **editor is an application** and ships JavaScript. The budget is not a statement about the editor.
- The CSS budget is enforced on the **gzip** size of the generated CSS (see `scripts/check-output.mjs`).

## Drafts, publishing and hosting

- The editor's **Publish** action writes the validated page through your `StorageAdapter` and,
  when the adapter implements `VersionedStorageAdapter`, records a version. It does **not**
  deploy files or invalidate a CDN.
- Autosave writes a **draft** to the adapter. Drafts are not public and are separate from the
  published page.
- `LocalStorageAdapter` is a browser convenience, not a multi-user backend: it stores the
  published page, one draft, a version index and up to 20 version snapshots in the same
  browser profile.
- Page JSON imports are capped at 512 KB before parsing. Larger files are rejected in the
  editor before they are read.
- **i18n scope:** built-in locales are `en` and `es`; custom message keys and
  schema-label translations can be injected (`registerMessages`,
  `registerSchemaLabels`) and an external translator can be adapted
  (`setTranslator`). Arbitrary locale codes and RTL/pluralization rules are not
  built into the editor i18n runtime; use the host app's translator adapter for
  those. Translation state is module-global (one active locale/translator per
  runtime), and built-in dictionaries keep strict `en`/`es` key parity.
- **Block packs (extension registry):** `registerBlockPack()`/`validatePage(..., { blocks })`
  accept blocks from trusted application/pack code. Schema validation, strict
  content validation, safe URLs, heading rules and `Block.customCss` validation
  still apply, but the extension renderer, custom editor and CSS string are not
  sandboxed or passed through the `customCss` parser. Packs own their 0 KB JS
  guarantee, accessibility, styling and CSS budget; built-in output gates only
  audit the built-in fixture. Custom palette labels/property labels fall back to
  the schema source strings until translated with `registerSchemaLabels()`.
- **Site theme/pack (`SiteTheme`):** the theme is applied outside `SavedPage`
  and wins over page global settings for the fields it declares (block
  styles/custom CSS remain highest). `theme.css` is trusted pack code (not
  sanitized like `Block.customCss`), counts toward the published CSS budget and
  must keep 0 KB JS; the pack owns its accessibility/performance. Theme color
  tokens are not automatically listed in the per-page Site Settings panel;
  `dark.mode: "attribute"` expects the host to set `data-theme="dark"` on
  `<html>`, and `dark.mode: "media"` follows `prefers-color-scheme` (no built-in
  toggle button). In the live editor canvas, global/theme CSS is scoped to
  `.canvas-container` (and pack CSS wrapped in `@scope`) so editor chrome is
  never restyled; the canvas still previews dark mode as a dark page inside the
  light editor chrome, and pack CSS targeting `body`/`:root` only applies in
  Preview/published. See `docs/theme-pack.md`.
- **Custom CSS** (`Block.customCss`) is intentionally not free-form: only the validated
  declaration allowlist (colors/tokens, visual typography, spacing, borders, radius,
  opacity, widths/heights and enums) is accepted; selectors, at-rules, `url()`, CSS
  functions, quotes, escapes and `!important` are rejected fail-closed
  (`invalid_custom_css`), with limits of 2,000 characters and 24 declarations per block.
  It is scoped to `.sb-<id>`, counts toward page CSS size and is not a substitute for
  site-wide themes or arbitrary selectors.
- **Elementor-style site settings scope:** global button typography and appearance are
  implemented (`GlobalSettings.buttons`: text/background colors with global tokens,
  non-negative radius, vertical/horizontal padding, reset to per-block defaults,
  compiled to `--sb-button-*` variables with CSS-only hover/focus, 0 KB JS). One global
  button style is supported in v1 (no separate primary/secondary tabs or configurable
  hover states). Global image sizes/quality/format conversion belong to the consumer
  `MediaAdapter` (not the core); site identity (logo, favicon, site name) belongs to
  the consumer's layout/head; global form-field styling is deferred until `lead_form`
  grows validation states; WooCommerce/ecommerce is out of scope for the MIT core.
- `LocalStorageAdapter` does not silently discard the oldest version when the browser quota is
  exhausted. It rolls back the failed write, throws `StorageQuotaError` and surfaces the alert
  in the editor; free space or delete old versions before retrying.
- `LocalPageRepository` (`venezia-builder/adapters/localPages`) stores multiple independent
  pages with per-page versions and drafts, validates unique slugs and cascades page deletion
  to its own versions/draft. Drafts live separately from published content: autosave and
  **Save draft** write the draft only, opening/reloading resumes the draft if present,
  Publishing creates a version and discards the draft, and deleting a page removes its draft.
  It migrates a legacy single `SavedPage` from `venezia_saved_page` to page `home`
  once without deleting the legacy key. With a `PageRepository`, `EditorApp` exposes the
  `Pages` panel (list/create/edit metadata/duplicate/open/delete pages) and a per-page `History` panel
  (draft card with Open/Discard draft, compare, restore, rename and delete versions for the active page); restoring a
  version loads it into the editor as dirty changes until you Publish. It is browser-local
  convenience storage, not a multi-user backend; routing, authentication, domains and tenancy
  are not provided.
- The `Pages` panel can export/import a `venezia-pages-backup` JSON file (format v2;
  v1 backups are still accepted; capped at 8 MB, 200 pages and 200 versions per page,
  validated fail-closed). It includes each page's slug, title, description, status,
  committed content, stored per-page draft and version history (snapshot plus version
  id, timestamp, status, label and block count). Import adds pages with new ids, fails
  without changes when a slug already exists or when the repository cannot restore a
  published page/draft/version history (needs `importVersion`, and for published pages
  with history `publishPage`/`deleteVersion`), and rolls back pages created if a write
  fails. Restored version history is subject to the target repository `maxVersions`
  retention. Page timestamps (`createdAt`/`updatedAt`/`publishedAt`), media files and
  hosting are not part of the backup and remain your responsibility.
- Version restore loads a snapshot into the editor; publish it to make it current. Hosting,
  media files and retention policies remain your responsibility.
- The Carousel is CSS-only by design. Autoplay is a continuous CSS marquee (not a JS-driven
  step-by-step Swiper) and keeps running when arrows/dots are enabled: controls overlay the
  marquee and, once a control is clicked, the carousel switches to manual scroll-snap via
  `#` anchors (`:target`) until the hash is cleared or the page is reloaded. The links
  update the URL hash. There is no fade effect, no `slidesToScroll` setting, no per-step
  autoplay and no automatic resume after interaction. `prefers-reduced-motion` disables the
  marquee and keeps manual scrolling.

## Security boundaries

- `validatePage()` is the only producer of a `ValidatedPage` and rejects invalid input fail-closed, but the
  library is **not** a WAF. Hosting, HTTP headers, TLS, secrets management and the receiving endpoints of
  your forms are your responsibility.
- No server, database or queue is included. Persistence is delegated to the storage adapter you choose; the
  included `SupabaseAdapter` uses **your** authenticated session and **your** row-level security policies —
  it never creates tables or RPCs, and a `service_role` key must never be used in front-end code.
- The editor's `PagePreview` iframe is sandboxed with no scripts, forms or top navigation. If you pass
  `previewUrl`, your route owns authentication, read-only behavior and headers; the iframe sandbox is not a
  substitute for server-side access control.

## Platform scope

- Pages are rendered at publish time from the validated JSON. Blocks are limited to the catalog shipped in
  this repository; adding block types is a contract change, not a configuration option.
- Anything requiring client-side state (carts, conditional logic, live filtering, A/B assignment in the
  browser) is outside the "0 KB JS" promise.

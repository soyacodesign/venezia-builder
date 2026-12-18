# Venezia Builder

Visual block-based page builder for SvelteKit. Semantic HTML + minimal CSS with **0 KB of JavaScript in the published core**; optional, declared and budgeted islands are available for analytics or interactions.

## Features

- **0 KB core JS**: the publish flow emits semantic HTML and CSS with no JavaScript runtime, inline handlers or third-party scripts. Optional islands (analytics, pixels, consent) are opt-in through an explicit allowlist, marked with `data-venezia-island`, and budgeted separately (see `docs/publishing.md`).
- **Validated content**: strict `validatePage()` with scheme allowlists, CSS value validation, size limits and branded `ValidatedPage`.
- **Publish gate**: `scripts/check-output.mjs` checks 0 KB JS by default (strict mode fails any script except JSON-LD), one `<h1>`, no skipped heading levels, JSON-LD, internal links and CSS budgets; with `--islands <allowlist.json>` it allows only declared, marked and budgeted island scripts.
- **35 block renderers**: Hero, Features, FAQ, Tabs, Toggle, Testimonials, Plans, Schedules, Gallery, Contact Info, Lead Form, Heading, Text, Button, Image, Divider, Spacer, Navbar, Columns, Container, Icon Box, Icon List, Image Box, Icon, Social Icons, Carousel, CTA, Stats, Team, Alert, Progress, Star Rating, Video, Audio and Map.
- **Site Settings**: global colors, fonts, typography roles, page background (color/gradient), layout, breakpoints and radius compiled to CSS variables.
- **Site theme/pack contract**: versioned `SiteTheme` layered over page settings (`colors`, `fonts`, semantic `--sb-color-*` tokens, CSS-only dark mode via `prefers-color-scheme` or `data-theme="dark"`, optional pack CSS). See `docs/theme-pack.md`.
- **CSS transitions**: optional duration/easing/delay for safe visual properties in base and responsive block styles, with 0 KB JS.
- **Privacy-friendly media**: native Audio, native/privacy-enhanced Video embeds and Map with safe outbound link or opt-in OpenStreetMap embed.
- **CSS-only lightbox**: optional per-gallery `:target` lightbox with accessible labels and no published JS.
- **Media picker**: optional `MediaAdapter` for image fields; `LocalMediaAdapter` stores HTTPS assets locally and `SupabaseMediaAdapter` uploads with AVIF/WebP conversion.
- **Templates and history**: starter template gallery with live preview, autosaved drafts, labeled published version history, restore and per-version visual diff.
- **Isolated iframe preview**: Preview mode renders the page in a sandboxed `PagePreview` iframe with real device widths so responsive media queries match the published output; optional `previewUrl` and canvas fallback.
- **Flexible containers**: Containers switch between column and row layouts and accept any widget via click or drag inside. An empty Container offers Elementor-style structure presets that build editable nested column containers, and the empty canvas adds a Container first.
- **SEO previews**: Google and WhatsApp cards fed by the page title, description, canonical URL and Open Graph fields.
- **Svelte 5 editor**: runes-based store with undo/redo, block previews and CSS variable compilation.
- **Split entries**: `venezia-builder/core` for Node/Svelte-free runtime; `venezia-builder/editor` for authoring and `venezia-builder/renderer` for SSR/publish (SvelteKit/Vite), plus the combined root export. See [Entries and runtimes](#entries-and-runtimes).
- **CSS budget**: CSS gzip ≤ 10 KB, CSS raw ≤ 14 KB, HTML + CSS gzip ≤ 8 KB and HTML ≤ 50 KB. See `docs/performance.md`.

> All 35 blocks are schema-driven and editable in the editor. Internal operating notes are not published in this repository.

## Installation

```bash
pnpm add venezia-builder
```

## Quick Start

### Editor route

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { EditorApp, EditorStore } from 'venezia-builder/editor';
  import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
  import 'venezia-builder/styles.css';

  const adapter = new LocalStorageAdapter({ key: 'my-gym-landing-page' });
  const store = new EditorStore();

  onMount(() => {
    store.load(adapter);
  });
</script>

<EditorApp {adapter} {store} />
```

### Published/render route

```svelte
<script lang="ts">
  import { blockRenderers } from 'venezia-builder/renderer';
  import type { ValidatedPage } from 'venezia-builder/core';
  import 'venezia-builder/styles.css';

  let { page }: { page: ValidatedPage } = $props();
</script>

<svelte:head>
  <title>{page.seo.title}</title>
  <meta name="description" content={page.seo.description} />
</svelte:head>

<main>
  {#each page.blocks as block (block.id)}
    {@const Renderer = blockRenderers[block.type]}
    {#if Renderer}
      <Renderer
        id={block.id}
        content={block.content}
        styles={block.styles}
        advanced={block.advanced}
      />
    {/if}
  {/each}
</main>
```

For a fully static HTML + CSS file, use the publish flow. `renderPublishedPage()` aggregates the block CSS automatically; pass a third argument only to override it.

### Entries and runtimes

| Entry | Runtime | Use it for |
|---|---|---|
| `venezia-builder/core` | Node ESM without a bundler (Svelte-free) | `validatePage`, defaults, CSS compiler, `SiteTheme`, island contract, SEO/diff helpers, repository/storage contracts and types |
| `venezia-builder/renderer` | SvelteKit / Vite / Svelte bundler | `.svelte` SSR renderers, `renderPublishedPage`, publish CSS helpers, templates, pack registration and i18n |
| `venezia-builder/editor` | SvelteKit / Vite / Svelte bundler (browser + SSR) | `EditorApp`, `PagePreview`, `EditorStore`, settings/controls, i18n and media adapters |
| `venezia-builder` | SvelteKit / Vite / Svelte bundler | Combined export kept for backwards compatibility |
| `venezia-builder/adapters/*` | Node ESM or bundler (no `.svelte`) | `LocalStorageAdapter`, `SupabaseAdapter`, `LocalPageRepository` |

`renderer`, `editor` and the root export contain Svelte 5 components, so they must be
compiled by a Svelte-aware bundler (SvelteKit/Vite). Importing them directly from raw
Node ESM is not supported: Node cannot load `.svelte` files. Pure Node/server logic
that does not render components lives in `venezia-builder/core`; SvelteKit SSR bundles
the renderer entry through Vite as usual.

## Documentation

- [Getting Started](docs/getting-started.md)
- [API Reference](docs/api.md)
- [Custom Blocks Guide](docs/custom-blocks.md)
- [Limits and Responsibilities](docs/limitations.md)
- [Project documentation](docs/README.md)

## Development & Verification

```bash
pnpm install
pnpm verify
pnpm lint
pnpm test:e2e
pnpm audit --prod
```

`pnpm verify` runs types, ESLint, Prettier, audit, coverage, tests, Svelte checks, package check, demo build, static publish and the 0 KB gate.

## License & model

**Core: MIT** — see [LICENSE](LICENSE). You can use, modify and redistribute the core, including commercially.

The project follows an **open core** model: everything in this repository is and will remain MIT. Future paid add-ons (premium block packs, the WordPress Pro plugin, agency/white-label tooling and managed services) are planned as **separate packages**, so nothing here is ever withdrawn from the MIT license.

**Trademark:** the MIT license covers the code. The project name and logo are not licensed for use in derivative products or services.

**No telemetry:** the library collects nothing. Page data stays in the storage you configure (your own `localStorage`, your database). There is no analytics, phone-home or tracking of any kind.

**Limits and responsibilities:** see [docs/limitations.md](docs/limitations.md) — forms, accessibility assistance and structured data have explicit boundaries you should know before shipping.

## Status

Pre-release (`0.1.1`): the API is not stable and there is no maintenance commitment yet. Contributions are **not** being accepted at this time - see [CONTRIBUTING.md](CONTRIBUTING.md).

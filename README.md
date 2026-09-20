# Venezia Builder

Visual block-based page builder for SvelteKit. Semantic HTML + minimal CSS with strictly **0 KB of JavaScript** in the published output.

## Features

- **0 KB Client JS**: Published pages ship strictly semantic HTML and CSS with 0 bytes of JavaScript runtime.
- **Strict Accessibility**: Validated headings hierarchy (exactly one `<h1>` per page, no level skipping), WCAG AA contrast, and semantic landmarks.
- **Extensible Architecture**: Framework-agnostic `core/` validators, pure dependency-injection adapters (`LocalStorageAdapter`, `SupabaseAdapter`), and Svelte 5 runes-powered editor.
- **Built-in Performance Budget**: Under 10 KB gzip CSS budget enforcement and zero hydration overhead.
- **Rich Gym / Fitness Blocks**: Hero, Features, FAQ (with FAQPage schema JSON-LD), Testimonials, Plans, Schedules, Gallery, Contact Info, and Lead Form.

## Installation

```bash
pnpm add venezia-builder
```

## Quick Start

### In your SvelteKit editor route:

```svelte
<script lang="ts">
  import { EditorApp } from 'venezia-builder';
  import { LocalStorageAdapter } from 'venezia-builder/adapters/localStorage';
  import 'venezia-builder/styles.css';

  const adapter = new LocalStorageAdapter({ key: 'my-gym-landing-page' });
</script>

<EditorApp {adapter} />
```

### In your published/render route:

```svelte
<script lang="ts">
  import { HeroRenderer, FeaturesRenderer, FaqRenderer } from 'venezia-builder';
  import type { ValidatedPage } from 'venezia-builder/core';
  import 'venezia-builder/styles.css';

  let { page }: { page: ValidatedPage } = $props();
</script>

<svelte:head>
  <title>{page.seo.title}</title>
  <meta name="description" content={page.seo.description} />
</svelte:head>

<main>
  <!-- Render blocks dynamically or with registry -->
  {#each page.blocks as block (block.id)}
    {#if block.type === 'hero'}
      <HeroRenderer content={block.content} styles={block.styles} />
    {/if}
  {/each}
</main>
```

## Documentation

- [Getting Started](docs/getting-started.md)
- [API Reference](docs/api.md)
- [Custom Blocks Guide](docs/custom-blocks.md)
- [Limits and Responsibilities](docs/limitations.md)
- [Architecture & Playbook](PLAYBOOK.md)

## Development & Verification

```bash
# Install dependencies
pnpm install

# Run strict verification gate
node scripts/verify.mjs

# Run linter
pnpm lint
```

## License & model

**Core: MIT** — see [LICENSE](LICENSE). You can use, modify and redistribute the core, including commercially.

The project follows an **open core** model: everything in this repository is and will remain MIT. Future paid
add-ons (premium block packs, the WordPress Pro plugin, agency/white-label tooling and managed services) are
planned as **separate packages**, so nothing here is ever withdrawn from the MIT license.

**Trademark:** the MIT license covers the code. The project name and logo are not licensed for use in
derivative products or services.

**No telemetry:** the library collects nothing. Page data stays in the storage you configure (your own
`localStorage`, your database). There is no analytics, phone-home or tracking of any kind.

**Limits and responsibilities:** see [docs/limitations.md](docs/limitations.md) — forms, accessibility
assistance and structured data have explicit boundaries you should know before shipping.

## Status

Pre-release (`0.1.0`): the API is not stable and there is no maintenance commitment yet.
Contributions are **not** being accepted at this time — see [CONTRIBUTING.md](CONTRIBUTING.md).

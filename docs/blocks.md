# Blocks Documentation — Venezia Builder

Venezia Builder ships **9 semantic renderers** with zero-runtime JavaScript in
the published output. The editor currently supports adding Hero; the rest of the
catalog is being wired into the schema-driven editor in F1.

## Catalog

| Block Type | Semantic Container | Editor | Key Schema Features |
|---|---|---|---|
| `hero` | `<section>` | ✅ | `title`, `subtitle`, `ctaText`, `ctaUrl`, `headingLevel` (default 1) |
| `features` | `<section>`, `<article>` | Partial | `title`, `subtitle`, `items` (`title`, `description`, `icon`), `headingLevel` |
| `faq` | `<section>`, `<details>`, `<summary>` | Pending | Native `<details>` accordion, RichText answers, `headingLevel` |
| `plans` | `<section>`, `<ul>`, `<li>` | Pending | Plan cards, highlighted state, price/period, features, CTA |
| `schedules` | `<section>`, `<table>`, `<caption>` | Pending | Semantic table with `<th scope="col">` |
| `gallery` | `<section>`, `<figure>`, `<img>` | Pending | Explicit `width`/`height`, `loading="lazy"` |
| `testimonials` | `<section>`, `<figure>`, `<blockquote>` | Pending | `<figcaption>` and `<cite>` author credit |
| `contact_info` | `<section>`, `<address>` | Pending | `<address>`, `tel:`, `mailto:`, hours |
| `lead_form` | `<section>`, `<form>` | Pending | Native form, HTTPS-only external `action`, configurable fields |

## CSS Architecture

- Each block has a stylesheet at `svelte/blocks/<type>/<type>.styles.css`.
- Blocks use `.sb-<type>` plus `.sb-<id>` instance classes.
- `compileBlockCss()` emits `.sb-<id>` overrides for `StyleProps`.
- Headings use configurable levels (`headingLevel: 1..6`), defaulting to 2 except Hero (1).
- `advanced.anchorId` is applied by the canvas/publish wrapper; renderers use their block id.

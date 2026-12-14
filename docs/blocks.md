# Blocks Documentation — Venezia Builder

Venezia Builder ships **23 semantic renderers** with zero-runtime JavaScript in
the published output. All blocks are schema-driven in the editor.

## Catalog

| Block Type | Semantic Container | Key Schema Features |
|---|---|---|
| `hero` | `<section>` | `title`, `subtitle`, `ctaText`, `ctaUrl`, `headingLevel` (default 1) |
| `features` | `<section>`, `<article>` | `title`, `subtitle`, `items` (`title`, `description`, `icon`), `headingLevel` |
| `faq` | `<section>`, `<details>`, `<summary>` | Native `<details>` accordion, RichText answers, `headingLevel` |
| `plans` | `<section>`, `<ul>`, `<li>` | Plan cards, highlighted state, price/period, features, CTA |
| `schedules` | `<section>`, `<table>`, `<caption>` | Semantic table with `<th scope="col">` |
| `gallery` | `<section>`, `<figure>`, `<img>` | Explicit `width`/`height`, `loading="lazy"` |
| `testimonials` | `<section>`, `<figure>`, `<blockquote>` | `<figcaption>` and `<cite>` author credit |
| `contact_info` | `<section>`, `<address>` | `<address>`, `tel:`, `mailto:`, hours |
| `lead_form` | `<section>`, `<form>` | Native form, HTTPS-only external `action`, configurable fields |
| `heading` | `<section>`, `h1`–`h6` | `text`, `headingLevel`, `align` |
| `text` | `<section>`, `<p>` | `text`, `align`, preserves line breaks |
| `button` | `<section>`, `<a>` | `label`, `url`, `variant` (primary/secondary), `align` |
| `image` | `<section>`, `<figure>`, `<img>` | Single `ImageValue`, caption, alt, dimensions |
| `divider` | `<section>`, `<hr>` | `style` (solid/dashed/dotted) |
| `spacer` | `<div>` | `size` (sm/md/lg) |
| `navbar` | `<header>`, `<nav>` | `brand`, links repeater, CTA, `sticky`; no-JS mobile menu |
| `columns` | `<section>`, `<article>` | Section heading + 2–4 column cards |
| `container` | `<section>` | Nested block tree; max depth 3, 50 children, 200 blocks/page |
| `icon_box` | `<section>`, `<article>` | Icon, heading, text and optional CTA; left/center alignment |
| `carousel` | `<section>`, `<article>` | Native horizontal scroll with scroll-snap; no JS |
| `cta` | `<section>` | Highlighted banner with heading, subtitle and CTA button |
| `stats` | `<section>`, `<dl>` | Semantic metric list with `<dt>`/`<dd>` pairs |
| `team` | `<section>`, `<article>` | Member cards with lazy portraits, name and role |

## CSS Architecture

- Each block has a stylesheet at `svelte/blocks/<type>/<type>.styles.css`.
- Blocks use `.sb-<type>` plus `.sb-<id>` instance classes.
- `compileBlockCss()` emits `.sb-<id>` overrides for `StyleProps`.
- Headings use configurable levels (`headingLevel: 1..6`), defaulting to 2 except Hero (1).
- `advanced.anchorId` is applied by the canvas/publish wrapper; renderers use their block id.
- Todos los bloques consumen variables globales (`--sb-type-h*`,
  `--sb-type-body`, `--sb-type-button`) mediante clases `.sb-type-*`; el
  stylesheet de tipografía se importa al final para ganar sobre el diseño base.

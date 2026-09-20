# Blocks Documentation — Venezia Builder

Venezia Builder provides a standard catalog of 9 semantic blocks with zero-runtime JavaScript overhead.

## Catalog

| Block Type | Semantic Container | Repeater | Key Schema Features |
|---|---|---|---|
| `hero` | `<header>` / `<section>` | ❌ | `title`, `subtitle`, `ctaText`, `ctaUrl`, `headingLevel` (default 1) |
| `features` | `<section>`, `<ul>`, `<li>` | ✅ | `title`, `subtitle`, `items` (`title`, `description`, `icon`), `headingLevel` |
| `faq` | `<section>`, `<details>`, `<summary>` | ✅ | Native HTML `<details>` accordion (zero JS), RichText answers, `headingLevel` |
| `plans` | `<section>`, `<ul>`, `<li>` | ✅ | Plan cards, highlighted state, price/period, newline/array features, CTA |
| `schedules` | `<section>`, `<table>`, `<caption>` | ✅ | Semantic table with `<th scope="col">` and accessible caption |
| `gallery` | `<section>`, `<figure>`, `<img>` | ✅ | Responsive image grid, explicit `width`/`height`, `loading="lazy"` |
| `testimonials` | `<section>`, `<figure>`, `<blockquote>` | ✅ | Semantic quotes with `<figcaption>` and `<cite>` author credit |
| `contact_info` | `<section>`, `<address>` | ❌ / ✅ (hours) | Semantic `<address>`, `tel:`, `mailto:`, structured opening hours |
| `lead_form` | `<section>`, `<form>` | ✅ (fields) | Native HTML form, HTTPS-only `action`, `submitLabel`, field configuration |

## CSS Architecture
- Each block has a dedicated stylesheet at `svelte/blocks/<type>/<type>.styles.css`.
- Blocks emit standard BEM-like classes prefixed with `.sb-<type>`.
- Override styling compiles cleanly to `.sb-<id>` via `compileBlockCss`.
- Headings support configurable levels (`headingLevel: 1..6`), defaulting to 2 (with `hero` defaulting to 1).

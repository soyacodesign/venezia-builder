# Blocks Documentation — Venezia Builder

Venezia Builder ships **35 semantic renderers** with zero-runtime JavaScript in
the published output. All blocks are schema-driven in the editor.

## Catalog

| Block Type | Semantic Container | Key Schema Features |
|---|---|---|
| `hero` | `<section>` | `title`, `subtitle`, `ctaText`, `ctaUrl`, `headingLevel` (default 1) |
| `features` | `<section>`, `<article>` | `title`, `subtitle`, `items` (`title`, `description`, `icon`), `headingLevel` |
| `faq` | `<section>`, `<details>`, `<summary>` | Native `<details>` accordion, RichText answers, `headingLevel` |
| `plans` | `<section>`, `<ul>`, `<li>` | Plan cards, highlighted state, price/period, features, CTA |
| `schedules` | `<section>`, `<table>`, `<caption>` | Semantic table with `<th scope="col">` |
| `gallery` | `<section>`, `<figure>`, `<img>` | Explicit `width`/`height`, `loading="lazy"`; optional CSS-only `:target` lightbox per gallery |
| `testimonials` | `<section>`, `<figure>`, `<blockquote>` | `<figcaption>` and `<cite>` author credit |
| `contact_info` | `<section>`, `<address>` | `<address>`, `tel:`, `mailto:`, hours |
| `lead_form` | `<section>`, `<form>` | Native form, HTTPS-only external `action`, configurable fields |
| `heading` | `<section>`, `h1`-`h6`, `<a>` | `text`, `headingLevel`, optional `link`, `align` |
| `text` | `<section>`, `<p>` | `text`, `align`, preserves line breaks |
| `button` | `<section>`, `<a>` | `label`, `url`, `variant` (primary/secondary), `align` |
| `image` | `<section>`, `<figure>`, `<img>` | Single `ImageValue`, caption, alt, dimensions |
| `divider` | `<section>`, `<hr>` | `style` (solid/dashed/dotted) |
| `spacer` | `<div>` | `size` (sm/md/lg) |
| `navbar` | `<header>`, `<nav>` | `brand`, links repeater, CTA, `sticky`; no-JS mobile menu |
| `columns` | `<section>`, `<article>` | Section heading + 2–4 column cards |
| `container` | `<section>` | Nested flex Container: `direction` (`column` default, `row`, `row-reverse`, `column-reverse`), `contentWidth` (`boxed`/`full`), `width`, `minHeight`, `justifyContent`, `alignItems`, `gapRow`, `gapColumn`, `wrap`, `alignContent`, opcional `responsive.tablet`/`responsive.mobile` con los mismos campos de layout; max depth 5, 50 children, 200 blocks/page; structure presets in an empty Container use a row container with percentage-width column containers (Elementor classic Container model, not atomic) |
| `icon_box` | `<section>`, `<article>` | Icon, heading, text and optional CTA; left/center alignment |
| `carousel` | `<section>`, `<article>` | CSS-only carousel: `slidesPerView` (+ tablet/mobile, 0 = inherit), `gap`, `autoplay`, `pauseOnHover`, `autoplaySpeed`, `direction`, `navigation` (`none`/`arrows`/`dots`/`both`), `arrowsPosition`/`dotsPosition` (`inside`/`outside`), `arrowsSize`, `dotsSize`, `dotsGap`; manual mode uses native scroll with scroll-snap and smooth behavior; CSS-only arrows/dots use `#` anchors (`:target`), with 24px dot hit areas and focus-visible outlines, and work with autoplay (overlay controls while marquee runs, pausing on carousel hover/focus, then manual scroll-snap after interaction); autoplay uses a continuous CSS marquee with accessible `aria-hidden` clones and pauses on hover/focus or `prefers-reduced-motion`; no JS |
| `cta` | `<section>` | Highlighted banner with heading, subtitle and CTA button |
| `stats` | `<section>`, `<dl>` | Semantic metric list with `<dt>`/`<dd>` pairs |
| `team` | `<section>`, `<article>` | Member cards with lazy portraits, name and role |
| `icon_list` | `<section>`, `<ul>`, `<li>` | Icon, text and optional link per item; optional heading/subtitle |
| `image_box` | `<section>`, `<article>`, `<img>` | Validated `ImageValue` with lazy loading, title, text, CTA and alignment |
| `icon` | `<section>`, `<a>` | Single icon from the static Lucide map; size, alignment, link and accessible label |
| `social_icons` | `<section>`, `<ul>`, `<a>` | Labeled social links with generic Lucide icons; left/center/right alignment |
| `tabs` | `<section>`, radio group + panels | CSS-only tabs using native radios, labels and `:checked`; no ARIA tablist or JS |
| `toggle` | `<section>`, `<details>`, `<summary>` | Native multi-open disclosure list with optional `openFirst` |
| `alert` | `<section>`, `<aside role="note">` | Static notice in `info`, `success`, `warning` or `error` style |
| `progress` | `<section>`, `<progress>` | Native progress element clamped to 0–100 with label and percentage |
| `star_rating` | `<section>`, `role="img"` | Five visual stars with accessible value, optional caption and alignment |
| `video` | `<section>`, `<figure>`, `<video>` / `<iframe>` | Native HTML5 video with HTTPS src/poster and captions track, or privacy-enhanced YouTube `youtube-nocookie` / Vimeo `dnt=1` embed from a validated video ID |
| `audio` | `<section>`, `<figure>`, `<audio>` | Native HTML5 audio with controls, preload metadata, captions track and optional caption |
| `map` | `<section>`, `<address>`, `<a>` / `<iframe>` | Privacy-safe location card with address and external maps link; optional opt-in OpenStreetMap embed from validated latitude/longitude/zoom (`loading="lazy"`) |

## CSS Architecture

- Each block has a stylesheet at `svelte/blocks/<type>/<type>.styles.css`.
- Blocks use `.sb-<type>` plus `.sb-<id>` instance classes.
- `compileBlockCss()` emits `.sb-<id>` overrides for `StyleProps`.
- Headings use configurable levels (`headingLevel: 1..6`), defaulting to 2 except Hero (1).
- `advanced.anchorId` is applied by the canvas/publish wrapper; renderers use their block id.
- Todos los bloques consumen variables globales (`--sb-type-h*`,
  `--sb-type-body`, `--sb-type-button`) mediante clases `.sb-type-*`; el
  stylesheet de tipografía se importa al final para ganar sobre el diseño base.
- Botones globales (`--sb-button-color`, `--sb-button-bg`, `--sb-button-radius`,
  `--sb-button-padding-y`, `--sb-button-padding-x`) se consumen con fallbacks en
  Button (primary/secondary), Hero CTA, Plans CTA, Navbar CTA, Lead Form submit,
  Map link y la forma del CTA; enlaces de texto no reciben fondo/padding de botón.

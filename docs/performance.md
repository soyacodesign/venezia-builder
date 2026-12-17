# Performance

Venezia Builder targets a fast static page, not an Elementor-style runtime.

## Published output

- **0 KB core JavaScript**: no runtime, no inline handlers, no third-party
  scripts. Consumer-declared islands (analytics/pixels/consent) are opt-in via
  allowlist with their own budgets and are excluded from core HTML/CSS budgets.
- **One CSS request**: shared + used block styles + typography roles.
- **No external fonts**: system fonts by default.
- **No CSS-in-JS** and no runtime style generation.
- **No external stylesheets** or font requests.
- Images use `width`, `height`, `alt`, `loading="lazy"` and `decoding="async"`.

## Budgets enforced by `scripts/check-output.mjs`

| Metric | Budget |
|---|---|
| CSS gzip | ≤ 10 KB |
| CSS raw | ≤ 14 KB |
| HTML | ≤ 50 KB |
| HTML + CSS gzip | ≤ 8 KB |
| CSS + HTML raw | ≤ 20 KB hard (14 KB warning) |
| JavaScript files | 0 |
| External stylesheets | 0 |
| Islands (opt-in allowlist) | ≤ 8 KB gzip each inline; ≤ 16 KB gzip total inline; 0 without allowlist |

The current fixture is around 2.2 KB CSS gzip, 6.5 KB HTML and 4.3 KB total
gzip.

## Elementor problems avoided

- No editor runtime in the published page.
- **No global kit CSS with unused widgets** or unreferenced global color/font
  tokens (published `:root` keeps only referenced tokens).
- No nested wrapper explosion beyond the blocks the author adds.
- No animations or scripts blocking first paint.
- No external font/icon requests by default.

## How to verify

```bash
node scripts/publish.mjs
node scripts/check-output.mjs
pnpm dogfood
pnpm verify
```

`pnpm dogfood` installs the packed tarball, publishes the four templates and
runs axe on the editor and the published pages.

## Lighthouse (nightly)

`pnpm lighthouse` publishes the fixture, runs Lighthouse 3 times (median) with
mobile settings and fails on:

| Metric | Budget |
|---|---|
| Performance | ≥ 0.95 |
| LCP | ≤ 2.5 s |
| CLS | ≤ 0.1 |
| TBT | ≤ 200 ms |
| Script size | 0 B |

Reports are written to `.lighthouseci/` and uploaded nowhere public. It runs in
CI nightly, not on every PR, to avoid runner flakiness.

Current representative result: Performance 0.98, LCP 0.8 s, CLS 0, TBT 160 ms,
Accessibility 100, SEO 100.

## Pending

- Media pipeline (WebP/AVIF) when the media library lands.

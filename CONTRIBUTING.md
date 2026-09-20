# Contributing

## Status: not accepting contributions yet

Venezia Builder is at `0.1.0` (pre-release) and is **not accepting external contributions at this time**.
Pull requests will be closed with a pointer to this document. This is a temporary policy, not a judgement
about your work.

**What you can do meanwhile**

- **Open an issue** to discuss a bug, an idea or a design question. That is welcome and useful.
- **Fork it.** The core is MIT: you can fork, modify, redistribute and use it commercially under the terms of
  [LICENSE](../LICENSE). You do not need our permission.

## Why contributions are closed for now

The project follows an **open core** model: this repository is MIT and stays MIT; paid add-ons
(premium block packs, the WordPress Pro plugin, agency tooling, managed services) will live in separate
packages. To keep that possible, contributions will only be accepted once a **Contributor License Agreement
(CLA)** is in place.

Without a CLA, any accepted contribution would be licensed under MIT by default (*inbound = outbound*), and
the project could never relicense or dual-license the affected code. That is a one-way door, so it is being
closed deliberately until the paperwork exists.

## When contributions open, the ground rules

1. **Run the gate.** `node scripts/verify.mjs` must exit 0 (tsc, unit and component tests, `svelte-check`,
   pack check, static publish, and the 0 KB JS gate). Lint must be clean.
2. **Small changes.** At most three files per change, one focused purpose. Conventional commit messages in
   English.
3. **The non-negotiables** (they are not up for debate in a PR):
   - No `{@html}` anywhere in `core/` or `svelte/`.
   - No inline event handlers (`on*=`) and no `<style>` blocks inside block renderers
     (`svelte/blocks/**`): a block's CSS lives in `<type>.styles.css`.
   - `validatePage()` is the only producer of a `ValidatedPage`; adapters accept only that type.
   - Every CSS value is validated by category before it is emitted. No raw CSS strings, no CSS functions.
   - A new block ships schema + renderer + stylesheet + tests, and must be registered in both registries.
4. **Documentation ships with the code.** A feature is not done without its `docs/` entry.

## Reporting security issues

Do not open a public issue for a vulnerability. Describe it to the maintainer privately, with a minimal
reproduction, and allow time for a fix before public disclosure.

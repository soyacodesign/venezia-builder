# Core Contract & Architecture — Venezia Builder

This document establishes the technical contracts, invariant enforcement, and guarantees of the `core/` package in **Venezia Builder**.

## 1. Agnostic Core Principles (Invariant I1 & I2)
- **100% Framework & Runtime Agnostic (I1):** `core/` contains pure TypeScript. It never imports Svelte, Node internal APIs (`node:*`), or browser globals (`window`, `document`, `localStorage`, `navigator`, `fetch`).
- **Zero-JS Public Output Guarantee (I2):** Neither `core/` nor `svelte/` will ever introduce raw `{@html}` or inline script execution handlers (`on*=`). The public output is strictly semantic HTML and minimal CSS variables compiled ahead-of-time.
- **Automated Invariant Guardians:** Tested by `core/invariants.test.ts`, which statically scans codebase files on every test run.

## 2. Branded Type Integrity (Invariant I3 & I4)
- **`ValidatedPage` Branding:** Only `validatePage()` is capable of producing a `ValidatedPage`. The domain brand (`unique symbol`) ensures compile-time prevention of unvalidated payloads reaching consumers.
- **Sanctioned `as` Assertions:** The primary sanctioned type assertion across `core/` is the domain branding assertion `return validated as ValidatedPage;` in `validatePage()`. A guarded index lookup in `core/blocks/registry.ts` (`blockRegistry[type as BlockType]`) operates safely behind `Object.prototype.hasOwnProperty.call(blockRegistry, type)`. All intermediate entities and schemas are explicitly constructed without type assertions.
- **Extensible block allowlist:** `BLOCK_TYPES` remains the built-in list (35 blocks) and `BlockType` its literal union. Additional block types are accepted only after a schema is registered (`registerBlockSchemas`) or supplied per call through `validatePage(input, { blocks })`. Registration is atomic and fail-closed: `type` must match `^[a-z][a-z0-9_]{0,63}$`, cannot collide with a built-in/registered type, and schemas are structurally validated (`BlockRegistryError`: `invalid_block_schema`, `block_type_exists`). Per-call schemas are isolated from global registrations so SSR can validate against an explicit pack.
- **Storage Boundaries:** `StorageAdapter` operates only on complete `SavedPage` (when reading via `load()`) or `ValidatedPage` (when writing via `save()`). Direct storage of unvalidated blocks is forbidden.

## 3. CSS Value Security (Invariant I9 & I6)
- **Strict Categorical Validation:** Values are strictly validated according to their specific CSS categories:
  - `CssLength`: Positive or signed numeric lengths with units (`px`, `rem`, `em`, `%`, etc.) or `0`. Prohibits CSS functions (`calc`, `clamp`, `min`, `max`, `url`, `image-set`, `attr`, `env`, `expression`) in MVP.
  - `CssLengthOrAuto`: Only allowed where CSS natively supports `auto` (margins, width, height, inset). `padding: auto` is rejected by design.
  - `CssColor`: Accepts **only** anchored hex (`#fff`, `#ffffff`, `#ffffffff`), `rgb()`/`rgba()` with clamped numeric channels (0–255, alpha 0–1), `hsl()`/`hsla()` with clamped angles and percentages (0–360, 0–100%), and internal CSS variable tokens (`var(--sb-c-*)`). Prohibits `url()`, `@import`, and unanchored payload injection.
  - `CssFontFamily`: Whitelist-validated in `validatePage` against strict identifier and quoted font-family tokens. Additionally, `formatFontFamily` in `core/compiler/css.ts` strips control characters, unquotes CSS generic font families (`serif`, `sans-serif`, `monospace`, etc.), and unconditionally escapes/wraps font names in double quotes, ensuring `:root` variable declarations remain fully isolated.
  - `CssIdentifier`: Requires safe CSS identifier syntax (`^-?[_a-zA-Z][_a-zA-Z0-9-]*$`).
- **Id Injection Defense:** `compileBlockCss` defensively validates block identifiers against safe CSS identifier syntax before interpolating `.sb-<id>`.
- **Compiler Defense-in-Depth (I8-7):** `compileBlockCss` and `compileGlobalCss` act as defense-in-depth: custom colors are validated before interpolation (`resolveColor` returns `null` if invalid), and `compileGlobalCss` drops any variable with an invalid identifier or non-conforming value (`color`, `font-family`, `borderRadius`, `sectionGap`, `background`). Shared pure predicates are located in `core/security/cssValues.ts`.
- **Global token pruning (published CSS):** `compileGlobalCss(settings, { usedColorIds, usedFontIds })` omits `--sb-c-*` / `--sb-f-*` declarations not referenced by the generated block/container/visibility CSS, while preserving tokens referenced internally by the global background and typography presets. `compilePublishedCss()` computes references with `collectUsedGlobalTokenIds()` (including `var(--sb-c-*, fallback)` in static block CSS) before emitting `:root`. Called without options, `compileGlobalCss(settings)` keeps all valid tokens for backwards compatibility and editor use.

## 4. Error Model, Content Scanning & Referential Integrity
- **Non-reflective Error Reporting:** `validatePage` fails closed, throwing `PageValidationError` with typed `ValidationIssue` entries (`ValidationCode` union). Error messages are synthesized internally and never reflect raw untrusted input strings back to UI/logs.
- **Value-Shape Content Validation (I8-5):** Rather than guessing by field name, `Block.content` is recursively scanned by value shape. A string is treated as a URL only if it starts with `//`, has `scheme://`, or its scheme is in `URL_LIKE_SCHEMES`. If treated as a URL, it must match the allowlist (`https:` with host, `mailto:`, `tel:`, `#` anchor). Any object containing a `src` property must conform to a complete `ImageValue`. Note: This heuristic protects free-form content in MVP until formal per-block schemas are introduced in Etapa 3 (I5).
- **Duplicate Block ID Prevention (I8-8):** `validatePage` enforces unique block IDs across the page, rejecting collisions with `duplicate_block_id` to prevent CSS rule clobbering.
- **JSON-LD Schema Enforcement (I8-6):** `seo.jsonLd` is strictly typed and validated against `JsonLdNode` (`FAQPage` or `ExerciseGym`/`HealthClub`). Strings in JSON-LD nodes reject `<` and `>` markup delimiters to prevent stored XSS vectors. Note: Serializing `<script type="application/ld+json">` with appropriate `</` character escaping is the explicit responsibility of the renderer in Etapa 4.
- **OG Image Safety:** `seo.og.image` requires HTTPS scheme with valid hostname.
- **Token Referential Integrity:** Tokens marked `{ source: 'global', tokenId: '...' }` must resolve to existing tokens in `GlobalSettings.colors` or `GlobalSettings.fonts`, or validation fails with `unknown_global_token`.

## 5. Compiler Safety
- **Mandatory Settings Signature:** `compileBlockCss(id, styles, breakpoints, settings)` requires `settings: GlobalSettings` as a mandatory 4th argument (I8-1). This avoids silent fallback to empty settings that previously caused global token declarations to be dropped.
- **Safe Token Resolution (`resolveColor` / `resolveFont`):** Return `string | null`. If an unresolvable token is encountered or a custom color is invalid, the CSS compiler omits the declaration cleanly instead of emitting invalid CSS.

## 6. Storage Adapters
- `StorageAdapter` implementations live outside `core/` (in `adapters/`).
- `LocalStorageAdapter` provides dependency injection for testability (`StorageLike`), fails closed with typed errors (`StorageReadError`, `StorageUnavailableError`, and `StorageQuotaError` for quota exhaustion), never logs or exposes raw user data, and never mutates or overwrites user data on parse failure. On quota errors it preserves the previous index, versions, draft and published page instead of pruning the oldest version.
- `PageRepository` is the additive multi-page contract (`core/storage/pageRepository.ts`): pure types/helpers (`isValidPageId`, `normalizePageSlug`) and a typed `PageRepositoryError`; writers accept `PageWriteInput.page: ValidatedPage` (I3/I4). Implementations live outside `core/` (`LocalPageRepository` in `adapters/localPageRepository.ts`, exported at `venezia-builder/adapters/localPages`); the legacy `StorageAdapter`/`LocalStorageAdapter` contracts remain unchanged and the two worlds are bridged only through validated page documents.

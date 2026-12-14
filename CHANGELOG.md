# Changelog

## 0.1.2 — 2026-12-14

### Patch Changes

- Barra de widgets rediseñada tipo Elementor: buscador, cuadrícula compacta de
  2 columnas con icono y nombre, y categorías plegables.
- Site Settings colapsado por defecto y alternancia con la paleta para liberar
  espacio del canvas; eliminado el overflow horizontal del editor.
- Historial de versiones más claro: oculta el borrador vacío y distingue el
  estado de cada versión publicada.

## 0.1.1 — 2026-12-14

Versión incremental. La API sigue siendo pre-release y 1.0 queda aparcado hasta
cerrar el contrato público. `0.1.1` cierra F2 (paridad de builder) sin publicar
1.0.

### Added

- Editor schema-driven: paleta, canvas y panel generados desde los registros;
  los 9 bloques se añaden y editan.
- Validación estricta de contenido y repeaters; campos desconocidos fallan con
  `unknown_property`.
- Jerarquía de headings a nivel página: un `h1`, empieza en `h1`, sin saltos.
- SEO conectado a guardar/publicar: description, OG, canonical, `lang` y JSON-LD
  con `@context`.
- i18n reactivo `en`/`es` con API exportada y metadatos de bloque traducidos.
- Errores de validación por campo en el panel con `aria-invalid`.
- Export de `SupabaseAdapter`, plantillas JSON y helper de CSS
  (`getBlockCss`, `getPageBlockCss`).
- Build completo del root con `svelte-package` (`dist/` con `.svelte` + JS +
  `.d.ts`) y runtime Node sin Svelte en `venezia-builder/core`.
- Gate axe en estados clave y de error; 0 violaciones WCAG 2.1 A/AA.
- `publint`, `attw`, spike de instalación limpia y CI con matriz Node 22/24.
- Dogfooding del tarball (`pnpm dogfood`): editor + 4 plantillas publicadas con
  axe, `h1` único y cero scripts; corre en CI nightly.
- Base v3: 8 widgets nuevos (Heading, Text, Button, Image, Divider, Spacer,
  Navbar, Columns) con schema, renderer SSR, CSS y tests.
- Site Settings v3: tipografías globales H1–H6/body/button compiladas a
  variables `--sb-type-*` con `@media`.
- Responsive v3: selector Desktop/Tablet/Mobile y estilos por breakpoint
  compilados a `@media`; el canvas cambia de ancho.
- Container con bloques hijos: validación recursiva, renderer anidado, canvas
  recursivo, edición de hijos y drag & drop dentro/entre containers; profundidad
  máxima 3.
- Tipografía global aplicada a todo el catálogo: títulos, cuerpo y botones usan
  `.sb-type-*` con las variables de Site Settings.
- Performance gate: HTML ≤ 50 KB, CSS+HTML gzip ≤ 8 KB, CSS+HTML crudo ≤ 20 KB,
  imágenes con `loading="lazy"`, `decoding="async"`, dimensiones y sin CSS
  externo. Documentado en `docs/performance.md`.
- Lighthouse CI nightly: 3 runs, mediana, Performance ≥ 0.95, LCP ≤ 2.5 s,
  CLS ≤ 0.1, TBT ≤ 200 ms y 0 B de scripts; reportes en `.lighthouseci/`.
- Navbar: menú móvil sin JS con checkbox/label CSS, opción `sticky` y CTA dentro
  de la navegación.
- Media library: `MediaAdapter`, `LocalMediaAdapter`, selector de imágenes en
  campos `image`, alta por URL, alt y dimensiones; upload opcional vía adapter.
- `SupabaseMediaAdapter` de ejemplo con upload real genérico (bucket inyectado),
  conversión WebP en cliente y borrado de objetos.
- Widgets v3 adicionales: Icon Box, Carousel sin JS con scroll-snap, CTA, Stats
  semántico y Team; schemas, renderers, CSS, i18n y tests.
- Galería de plantillas con vista previa real y aplicación con undo.
- Borradores con autosave, publicación explícita e historial persistente de las
  últimas 20 versiones en `LocalStorageAdapter`.
- Vista previa SEO de Google y WhatsApp con edición de título, descripción,
  canónica, idioma y Open Graph.
- Entradas separadas `venezia-builder/editor` y `venezia-builder/renderer`.
- Changesets para versionado y publicación.
- Conversión de imágenes a AVIF con fallback a WebP en `SupabaseMediaAdapter`.

### Changed

- Historial agrupa ediciones de teclado por 750 ms o blur.
- Renderers usan `svelte:element` para headings.
- CI con permisos mínimos, concurrencia, nightly, actions por SHA y Dependabot.
- Documentación de API, ADRs y estado alineada con `dist`.

### Fixed

- IDs duplicados en canvas, `anchorId`, `<title>` escapado y preview de estilos.
- Galería alineada con `ImageValue` (`src`, `alt`, `width`, `height`).
- Contraste del panel vacío y del botón de borrar bloque.
- `lead_form` exige action HTTPS y tipos de campo permitidos.
- Colores primarios de `crossfit_box`, `martial_arts` y `yoga_pilates`
  ajustados para superar 4.5:1 en CTAs y botones publicados.

### Security

- `zod` y `devalue` actualizados; `pnpm audit --prod` limpio.
- Allowlist de URLs y validación de CSS/tokens sin valores crudos.

# Changelog

## 0.1.5 — 2026-12-19

Release 0.1.5: chrome arquitectónico terracota con topbar responsive, estado vacío del lienzo con inicio rápido y atajo `/`, e iconos de widgets Blueprint con tarjetas chip.

### Added

- **Tema arquitectónico del editor:** tokens oscuros terracota (`--vz-editor-primary`, `--vz-editor-accent-fg` para texto/iconos/foco AA, `--vz-editor-on-primary` blanco, superficies y estados), `--vz-editor-color-scheme` heredado para preparar futuros temas Light/Mono y preview claro fijo. Migración de foregrounds del chrome a `--vz-editor-accent-fg`.
- **Topbar responsive:** acciones secundarias agrupadas en menú `⋯` con `aria-haspopup`/`aria-expanded`, cierre con Escape y retorno de foco por debajo de 1120 px; selector de dispositivo en el menú por debajo de 700 px manteniendo Preview y Publicar visibles; errores de validación en fila adicional.
- **Estado vacío del lienzo:** título, subtítulo, CTA principal `+ Add container` primero, separador "Or start with" / "O empieza con" y 4 tarjetas de inicio rápido con wireframes (Añadir widget, 2 columnas 50/50, Sección hero y Plantillas). "Añadir widget" y el atajo `/` abren la pestaña Elementos, expanden el panel si está colapsado y enfocan el buscador; Plantillas abre la galería con explorar e importar plantillas. i18n EN/ES, layout 4→2 columnas y targets de 44 px en móvil; en preview solo queda la copia no interactiva.
- **Iconos Blueprint y tarjetas chip:** `WidgetIcon.svelte` renderiza 35 pictogramas propios por tipo de bloque (rejilla 24×24, trazo 1,5, geometría propia y acento terracota vía `--vz-editor-icon-accent`) sin cambiar `BlockSchema.icon`, con fallback a Lucide/`Box` para packs externos; la paleta usa tarjetas fila con chip de icono de 28 px y nombre a la izquierda, InsertPicker chip de 32 px y Navigator 16 px.

### Fixed

- **Drag & drop en Firefox:** `CanvasBlock.handleDrop` deriva el lado before/after de las coordenadas del evento `drop` si Firefox omite el último `dragover`, evitando descartar inserciones válidas; el E2E de paleta usa un gesto de ratón con pasos intermedios para evitar flakiness de `dragTo` en CI.

## 0.1.4 — 2026-12-17

Release 0.1.4: extensibilidad (bloques, i18n, islas y tema/pack), multi-página completa y estilos globales.

### Added

- **Registro de bloques extensible:** `registerBlockSchemas`/`BlockRegistryError`, `validatePage(input, { blocks })` con registro aislado por llamada y `registerBlockPack` en Svelte (schema, renderer SSR, CSS, editor opcional y catálogo de paleta, con disposer y colisiones fail-closed). Un pack externo añade bloques sin tocar el core; docs en `custom-blocks.md`.
- **i18n inyectable:** `registerMessages` (claves/overrides EN/ES con disposer), `setTranslator` (adaptador de traductor externo con fallback), `refreshTranslations` y `registerSchemaLabels` (labels de bloques/categorías/propiedades para packs); `t()` acepta claves propias.
- **Política 0 KB + islas declaradas:** contrato `IslandDeclaration`/`IslandAllowlist` y gate `scripts/check-output.mjs --islands <allowlist.json>` con marcador `data-venezia-island`, allowlist fail-closed, `src` externo HTTPS, presupuesto de 8 KB gzip por isla inline y 16 KB gzip total inline. Sin allowlist el gate sigue estricto 0 KB; docs en `publishing.md`.
- **Tema/pack de sitio:** `SiteTheme` versionado externo a `SavedPage` (`parseSiteTheme`, `applySiteTheme`, `compileSiteThemeCss`) con colores, fuentes, tokens semánticos `--sb-color-*`, dark mode CSS-only (`prefers-color-scheme` o `data-theme="dark"`), fondo, botones y CSS del pack; integrado en `renderPublishedPage`, `compilePublishedCss`, preview, plantillas, `EditorApp` (`siteTheme`) y `EditorStore.setSiteTheme()`. Docs en `theme-pack.md`.
- **Multi-página (continuación):** historial y diff por página, edición de metadatos (slug/título/descripción), borradores separados por página con descarte, duplicar página, backup/export e import v2 (incluye historial de versiones con rollback), búsqueda/filtro por título o slug y persistencia de la página activa en la URL de la demo.
- **CSS personalizado seguro:** `Block.customCss` con parser declarativo por allowlist (colores/tokens, tipografía, espaciado, bordes, radio, opacidad y medidas; límites 2.000 caracteres y 24 declaraciones), validación en `validatePage` (`invalid_custom_css`), editor en la pestaña Advanced y compilación aislada `.sb-<id>` en preview y publicado.
- **Botones globales:** `GlobalSettings.buttons` (`color`, `backgroundColor`, `borderRadius`, `paddingY`, `paddingX`) compilado a `--sb-button-*`, consumido por Button/Hero/Plans/Navbar/Lead Form/Map/CTA con hover/focus CSS-only y sección **Botones** con restablecer en Site Settings.
- **Backups de páginas:** formato `venezia-pages-backup` v1/v2 con validación fail-closed, export/import desde el panel Páginas y restauración de historial.

### Changed

- **Podado de tokens globales:** el CSS publicado omite tokens `--sb-c-*` / `--sb-f-*` no referenciados por bloques, tema, layout o presets globales.
- **Limpieza de frontera pública:** `check-public-boundary.mjs` ahora también escanea el contenido trackeado para evitar referencias internas.

### Fixed

- **Historial:** las marcas de tiempo de versiones incluyen segundos para distinguir publicaciones del mismo minuto.
- **Panel Páginas:** `EditorStore.clearError()` evita mostrar el error crudo en la topbar tras un error tratado en el panel; acciones compactas y formularios inline más claros.

## 0.1.3 — 2026-12-17

Release 0.1.3: paridad del editor estilo Elementor, catálogo ampliado, carrusel CSS-only y multi-página.

### Added

- **Multi-página:** contrato `PageRepository`/`VersionedPageRepository`, adaptador público `venezia-builder/adapters/localPages` (`LocalPageRepository`) con índice de páginas, contenido y versiones por página, slugs únicos normalizados, borrado en cascada, rollback ante cuota y migración única desde el documento legacy `venezia_saved_page`; panel **Páginas** en el editor para listar, crear, abrir y eliminar en dos pasos; props `repository`/`pageId` en `EditorApp` y métodos multi-página en `EditorStore`; demo `/pages`; i18n EN/ES y docs.
- **Editor estilo Elementor:** panel lateral único y colapsable (Widgets/Bloque/Sitio/Capas), paleta compacta con búsqueda y categorías plegables, lienzo vacío con "Añadir contenedor", Container Flexbox clásico con controles de layout y overrides responsive por dispositivo, selector de estructura, panel flotante Estructura, Navigator recursivo, edición inline en Heading/Text/Button, inserción exacta con `+`, drag desde paleta, barra flotante por bloque, menú contextual, atajos de teclado, preview en iframe aislado (`srcdoc`, `sandbox=""`), plantillas personalizadas con IO JSON, vista previa SEO y medidas de accesibilidad/axe.
- **Estilos y Site Settings:** fondo global de página, tipografía por roles H1–H6/body/button, transiciones CSS configurables (duración/easing/delay), hover CSS-only con overrides responsive por dispositivo, visibilidad por dispositivo y animaciones CSS respetando `prefers-reduced-motion`.
- **Catálogo (35 bloques):** nuevos widgets P3 (Icon List, Image Box, Icon, Social Icons, Tabs CSS-only, Toggle nativo, Alert, Progress nativo, Star Rating, Video), Audio nativo y Map seguro; embeds de vídeo con privacidad (`youtube-nocookie`, Vimeo `dnt=1`), mapa OpenStreetMap por coordenadas y lightbox CSS-only en Gallery.
- **Carrusel CSS-only:** `autoplay`, `pauseOnHover`, `autoplaySpeed`, `direction`, `gap`, `slidesPerView` responsive; flechas y puntos `:target` con áreas táctiles de 24 px, foco visible, pausa al hover/focus sobre todo el carrusel y autoplay marquee activo con navegación superpuesta.
- **Historial:** diff visual por versión, poda configurable (`maxVersions` 1–100), borrado individual, renombrado de etiquetas y restauración de borradores/versiones.

### Fixed

- Scrollbars duplicadas y scroll horizontal del canvas; desbordes y alertas de validación en la topbar; errores de validación obsoletos al cambiar de página; filas de color recortadas en Site Settings; validación de headings deduplicada y mapeo de errores anidados; hitos de historial y cuota con rollback; títulos de página preservados al guardar y acciones compactas en el panel Páginas.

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

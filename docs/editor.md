# Documentación de Arquitectura: Editor y Site Settings

## 1. Visión General
El editor visual de **Venezia Builder** está estructurado sobre componentes reactivos de Svelte 5 (`runes`) y desacoplado completamente de la persistencia de datos mediante el contrato `StorageAdapter`.

## 2. Inyección Reactiva de CSS (Sin Re-renders de Bloques)
Para garantizar la máxima fluidez y performance en tiempo de diseño:
- Las variables globales CSS (colores, fuentes, gap de sección, breakpoints, radio de bordes) se compilan con `compileGlobalCss(settings)`.
- El resultado se inyecta en el documento con un elemento `<style>` vacío en `<svelte:head>` referenciado mediante `bind:this={styleEl}` y actualizado dinámicamente en un `$effect` asignando `styleEl.textContent = store.globalCss`.
- **Manipulación DOM controlada**: La asignación de `textContent` sobre el nodo `<style>` enlazado cuenta con la directiva justificada `eslint-disable-next-line svelte/no-dom-manipulating`. Constituye la única manipulación directa de DOM en la app cliente del editor, motivada por la incapacidad técnica de Svelte para evaluar expresiones reactivas dentro del tag `<style>` estático (I8-10). No afecta el output publicado (I2 intacto).
- **Efecto clave**: Cualquier ajuste en el panel de Site Settings actualiza instantáneamente las variables `--sb-*` en el stylesheet de la página. El DOM de los bloques nunca se desmonta ni recrea, permitiendo una experiencia visual fluida.

## 3. Manejo de Estado (`EditorStore`)
- Implementado con runas `$state` en `svelte/stores/editorStore.svelte.ts`.
- `currentPage`: Representa el estado actual `SavedPage`.
- `isDirty`: Rastrea modificaciones pendientes de guardado.
- `save(adapter)`: Valida la página actual antes de guardar (`validatePage`). Si la validación falla, no toca el adapter y marca `lastError`.
- `saveDraft(adapter)`: Guarda un borrador en adapters que implementan `VersionedStorageAdapter`.
- `publish(adapter)`: Publica y, si el adapter lo soporta, crea una versión persistente.
- `loadVersions(adapter)` / `restoreVersion(adapter, id)` / `compareVersion(adapter, id)` / `renameVersion(adapter, id, label)`: Historial de versiones publicado, comparación con la página actual sin mutar el estado y renombrado de etiquetas.
- `applyTemplate(page)`: Valida y aplica una plantilla, dejando un paso de undo.
- `updateSeo(patch)`: Actualiza metadatos SEO y Open Graph.
- `load(adapter)`: Carga y asigna el resultado validado `this.currentPage = validatePage(data)`, garantizando integridad estructural contra payloads manipulados.

## 4. Accesibilidad y Estándares WCAG AA
- El panel `SiteSettingsPanel.svelte` y el kit de controles usan densidad compacta en escritorio (controles de ~32 px de alto) y restauran objetivos táctiles de $44 \times 44$ px en `@media (max-width: 1024px), (pointer: coarse)`.
- Todos los campos cuentan con etiquetas explícitas (`<label for="...">`) o spans accesibles para lectores de pantalla (`.sr-only`).

## 5. Internacionalización (`svelte/i18n`)
- Cero strings visibles hardcodeados. Todas las cadenas de texto se gestionan mediante la función tipada `t(key, params)` en `svelte/i18n`.
- Paridad 1:1 estricta entre los diccionarios `en` y `es` validada por suite de tests unitarios.

## 6. Estrategia de Testing (Etapa 3)
- **Entorno jsdom selectivo**: `vitest.config.ts` mantiene `environment: 'node'` por defecto para velocidad en tests de TS puro (`core/`, `adapters/`). Los tests de componentes que requieren DOM interactivo utilizan la anotación `// @vitest-environment jsdom` por archivo.
- **Renderizado SSR de Bloques**: La verificación de SSR de los renderers (`*Renderer.svelte`) se realiza sin navegador mediante `render()` de `svelte/server` en entorno Node puro, asegurando que el output sea HTML semántico libre de scripts y handlers inline.
- **Mapeo estático de Iconos**: Para cumplir con el principio de seguridad y tree-shaking, los iconos se resuelven contra un diccionario estático predefinido de `@lucide/svelte` con fallback seguro, sin imports dinámicos en tiempo de ejecución.

## 7. Kit de Controles, Canvas DnD y Flujo E2E
- **Kit de Controles**: 6 controles reutilizables con densidad compacta en escritorio y targets $\ge 44$px en táctil/móvil (`ColorControl`, `TypographyControl`, `SpacingControl`, `BorderControl`, `IconControl`, `RepeaterControl`).
- **Canvas con DnD**: `Canvas.svelte` y los contenedores anidados implementan reordenamiento accesible mediante `svelte-dnd-action` (`use:dragHandleZone` + `use:dragHandle`) con `flipDurationMs: 150`. El placeholder sombra se previsualiza en estado local (`dragPreview`/`dragChildren`) para no ensuciar el store; al soltar, `onfinalize` confirma con `editorStore.moveBlock`/`reorderBlocks`.
- **Panel único**: `EditorApp.svelte` concentra la edición en un solo panel lateral de 320 px con pestañas `Widgets`, `Bloque`, `Sitio` y `Capas`, más un botón para colapsarlo a un riel de 44 px. Al añadir un widget se abre la pestaña `Bloque`; seleccionar un bloque en el canvas también la abre.
- **Navigator**: `NavigatorPanel.svelte` muestra el árbol recursivo de bloques y contenedores con sangría, permite plegar/expandir contenedores y seleccionar cualquier nodo sin ambigüedad. Para el bloque seleccionado ofrece acciones de subir, bajar, duplicar y eliminar.
- **Edición inline**: doble clic sobre un bloque `heading`, `text` o `button` abre `InlineEditor.svelte` en el propio canvas con la misma tipografía y estilos del bloque. `Enter` (o `Ctrl/Cmd+Enter` en texto) o perder el foco confirma; `Esc` sale sin salir de la página. Solo está activa fuera de Preview.
- **Panel de Widgets**: `BlockPalette.svelte` usa una cuadrícula compacta de 2 columnas con icono y nombre, buscador con normalización de acentos y categorías plegables (Diseño, Básicos, Contenido, Medios, Formularios). El clic añade el widget; no hay botón "Add" repetido por tarjeta. Incluye botones rápidos de 2, 3 y 4 columnas que crean un Container en fila (`direction: 'row'`, `gapRow/gapColumn: '0px'`) con Containers hijos en columna de ancho `50%`, `33.333333%` o `25%` y `contentWidth: full`, listos para recibir cualquier widget; el primer hijo queda seleccionado y se puede añadir desde la paleta o arrastrando. Es el modelo del Container clásico de Elementor, no el modelo atómico.
- **Container flexible**: el panel de propiedades del Container (Contenido) expone el layout del Container clásico de Elementor: dirección (columna/fila y sus inversas), ancho del contenido (caja/ancho completo), ancho, altura mínima, contenido justificado, alinear elementos, huecos de fila/columna, envoltura y alinear contenido. `compileContainerLayoutCss()` compila esos valores a CSS estático por bloque (con colapso a `width: 100%` y `flex-wrap: wrap` en el breakpoint móvil configurado) tanto en publicado como en el canvas/preview del editor. Se aumenta la profundidad máxima de bloques a 5 para permitir fila → columna → fila → columna → widget. El overlay de selección del Container queda por debajo del contenido interior, de modo que el botón `+ Insertar widget`, los hijos anidados y las zonas de drag & drop reciben clic y drop reales; el borde/padding exterior y el toolbar siguen seleccionando el Container.
- **Site Settings**: `SiteSettingsPanel.svelte` edita colores, fuentes, roles tipográficos (`h1`–`h6`, `body`, `button`), fondo global de página (color y/o gradiente con tokens globales), container width, section gap, breakpoints tablet/móvil y borderRadius. `compileGlobalCss()` emite `--sb-page-bg-color`/`--sb-page-bg-image` y una regla `body` solo cuando hay fondo; el canvas usa esas variables para previsualizarlo. El lightbox queda fuera del alcance 0 KB JS.
- **Panel de Propiedades**: `PropertiesPanel.svelte` organiza la edición en 3 pestañas (`Content`, `Style`, `Advanced`), soportando la customización de clases, anchors y atributos del bloque seleccionado. `Style` expone fondo, color de texto, padding, margin, tipografía, borde, radio de borde, sombra, opacidad y gradiente usando los controles existentes y lo que ya compila `core/compiler/css.ts`. `SpacingControl` permite enlazar los 4 lados para editar padding o margin de forma uniforme. El selector `Normal / Hover` edita el subconjunto hover (`color`, `backgroundColor`, `gradient`, `borderRadius`, `border`, `shadow`, `opacity`) por dispositivo activo (escritorio, tablet o móvil), lo guarda en `styles.hover` o `responsive[device].hover` y lo previsualiza al pasar el cursor por el bloque en el canvas. En estado Normal, el fieldset `Transition` configura duración (0–5000 ms), easing y retardo opcional; solo anima propiedades visuales seguras y se compila a CSS estático.
- **Visibilidad y animación**: `Advanced` permite ocultar en tablet y móvil y elegir animación `none` / `fade-up` / `fade-in`. Los renderers reciben las clases `sb-hide-tablet`, `sb-hide-mobile`, `sb-anim-fade-up` y `sb-anim-fade-in` mediante `advancedClasses()`. `compileVisibilityCss()` genera los `@media` con los breakpoints de Site Settings y las animaciones son CSS puro con respeto a `prefers-reduced-motion`.
- **Preview mode**: el botón `Preview` de la topbar oculta paleta, paneles laterales, botones de edición, bordes y overlays, manteniendo el selector Desktop/Tablet/Móvil; `Esc` sale del modo preview. Por defecto el preview se renderiza en un iframe aislado (`PagePreview.svelte`) con `srcdoc` sandboxed (`sandbox=""`, sin scripts ni formularios), los mismos renderers de bloque y el CSS de `compilePublishedCss()`, usando anchos reales por dispositivo (móvil `min(390, breakpoint.mobile)`, tablet `breakpoint.tablet`, escritorio `max(1200, containerWidth, breakpoint.tablet + 1)`) para que las media queries coincidan con el publicado. `EditorApp` acepta `previewUrl` opcional para una ruta de preview del consumidor e `iframePreview={false}` para conservar el canvas actual como fallback.
- **Acciones por bloque**: `CanvasBlock.svelte` muestra una barra flotante en hover, foco o selección con asa de arrastre, nombre del widget, edición, subir, bajar, duplicar, eliminar y menú de más acciones. El asa usa `dragHandleZone`/`dragHandle` de `svelte-dnd-action` y permite reordenar con puntero, táctil o teclado (`Space`/`Enter` inicia, flechas mueven, `Space`/`Enter` o `Esc` salen). El botón de edición abre la edición inline en Heading/Text/Button y selecciona el bloque para editar sus propiedades en el resto. Duplicar regenera IDs en todo el subárbol, respeta los límites de 50 hijos por contenedor, 100 bloques raíz y 200 bloques por página, y registra undo.
- **Menú contextual de bloque**: `BlockContextMenu.svelte` se abre con clic derecho sobre un bloque, con `Shift+F10`/tecla Menú o con el botón de acciones del toolbar. Agrupa editar texto inline (Heading/Text/Button), insertar antes/después, subir/bajar, duplicar y eliminar. Soporta flechas, `Home`, `End`, `Esc` (cierra y devuelve el foco), cierre al hacer clic fuera, targets de 44 px y textos i18n EN/ES; no modifica el output publicado.
- **Insertar en posición exacta**: cada bloque ofrece botones `+` para insertar antes del primer bloque y después de cualquier bloque, incluidos contenedores vacíos y el lienzo vacío. El botón abre `InsertPicker.svelte` con buscador y cuadrícula de widgets; el widget elegido se inserta en el índice exacto con `store.addBlock(type, parentId, index)`.
- **Drag desde la paleta**: las tarjetas de `BlockPalette.svelte` son arrastrables. Al arrastrar sobre un bloque se muestra una línea de inserción arriba o abajo según la posición del puntero; soltar inserta antes o después en el mismo contenedor. También se puede soltar en el lienzo o contenedor vacío.
- **Pruebas End-to-End (E2E)**: La suite de Playwright (`examples/sveltekit-demo/e2e/editor.spec.ts`) valida el ciclo de vida completo en navegadores de escritorio (Chromium) y móviles (Pixel 7): adición de bloque Hero desde paleta $\to$ edición en vivo de título $\to$ compilación y reflejo reactivo de variables globales CSS en `:root` $\to$ guardado a `LocalStorageAdapter` $\to$ recarga y verificación de persistencia.

## 8. Publicación Estática y CSS Plano (Etapa 4)
1. **CSS Plano por Bloque (`<type>.styles.css`)**: El CSS estático de los bloques ya no utiliza `<style>` scoped en componentes Svelte (I8-14). Reside en `svelte/blocks/<type>/<type>.styles.css` y se concatena en el archivo estático plano `styles.css`.
2. **Precedencia y Clases de Instancia**: Cada renderer incluye la clase de tipo y de instancia: `class={`sb-<type> sb-${id} ${advanced?.customClass ?? ''}`.trim()}`. El orden en `styles.css` es `:root` global $\to$ CSS plano de bloques $\to$ overrides compilados de `StyleProps` (`.sb-<id>`), garantizando que la personalización gane por orden a igual especificidad sin conflictos de hashes Svelte.
3. **Gate «0 KB JS»**: El gate automatizado (`scripts/check-output.mjs`) inspecciona recursivamente la salida publicada, garantizando 0 KB JS, ausencia de inline handlers, HTML válido, jerarquía estricta de encabezados y cobertura total de reglas para clases `sb-*`.

## 9. Plantillas, borradores y versiones
- **Galería de plantillas** (`svelte/templates/TemplateGallery.svelte`): lista las 4 plantillas iniciales y plantillas personalizadas guardadas en `localStorage`, valida cada una con `validatePage` y renderiza una vista previa real con los renderers. La vista previa usa IDs prefijados y `@scope` para no colisionar con el canvas ni filtrar variables al editor.
- **Plantillas personalizadas e IO**: guardar la página actual como plantilla con nombre, eliminar plantillas personalizadas, exportar la página a `venezia-page.json` e importar JSON validado para aplicarlo al editor. Los errores de validación se muestran en la propia galería. El JSON exportado incluye `schemaVersion: 1`; las importaciones rechazan archivos de más de 512 KB antes de leerlos o parsearlos, y las versiones de esquema no soportadas fallan cerrado con `PageValidationError`.
- **Aplicar plantilla**: `EditorStore.applyTemplate(page)` valida y sustituye la página actual, registrando un paso de undo.
- **Autosave**: `EditorApp` guarda un borrador con debounce (1,5 s) cuando el adapter implementa `saveDraft`; el botón de borrador sigue disponible para guardado manual.
- **Versiones**: `LocalStorageAdapter` mantiene las últimas 20 versiones publicadas por defecto; la retención es configurable con `maxVersions` (1–100). El índice de metadatos vive en `<key>:versions` y cada snapshot en `<key>:version:<id>`, por lo que `listVersions()` no parsea los snapshots; el formato antiguo `{ info, page }[]` se migra al leer. El panel `VersionsPanel.svelte` muestra el tamaño actual de la página, el número de bloques de cada versión, permite editar su etiqueta, abrir el borrador, restaurar o eliminar versiones concretas y comparar la página actual con una versión publicada. El diff lista bloques añadidos, eliminados, modificados o movidos, las áreas afectadas (contenido con campos por nombre, estilos, responsive, avanzado, orden, tipo) y si cambiaron SEO o los ajustes del sitio; se calcula con `diffPageVersions()` sin modificar la página ni el historial. Las etiquetas se muestran en el historial y en la cabecera del diff. Si `localStorage` alcanza la cuota, el adapter lanza `StorageQuotaError`, conserva la página publicada, el borrador y las versiones existentes (sin podar la más antigua) y el editor muestra el aviso en la barra superior para liberar espacio o borrar versiones antes de reintentar.
- **Publicar vs borrador**: publicar escribe la página principal y crea la versión; el borrador vive en una clave separada. El despliegue estático sigue siendo responsabilidad del consumidor.

## 10. Vista previa SEO
- `SeoPanel.svelte` edita título, meta descripción, canónica, idioma y metadatos Open Graph.
- Renderiza tarjetas de vista previa de Google y WhatsApp con recorte visual de título/descripción.
- Los cambios se reflejan en `SavedPage.seo` y se validan al publicar con el resto de la página.

## 11. Atajos de teclado

Los atajos se ignoran cuando el foco está en un `input`, `textarea`, `select`, elemento editable o cuando hay un modal abierto.

| Atajo | Acción |
|---|---|
| `Ctrl/Cmd+Z` | Undo |
| `Ctrl/Cmd+Shift+Z` o `Ctrl+Y` | Redo |
| `Ctrl/Cmd+D` | Duplicar bloque seleccionado |
| `Delete` o `Backspace` | Eliminar bloque seleccionado |
| `Shift+F10` o tecla Menú | Abrir el menú contextual del bloque enfocado |
| `Esc` | Cerrar el menú contextual o deseleccionar bloque |

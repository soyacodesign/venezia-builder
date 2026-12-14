// svelte/i18n/messages.ts

export type MessageKey =
  | 'settings.title'
  | 'settings.colors'
  | 'settings.colors.add'
  | 'settings.colors.name'
  | 'settings.colors.value'
  | 'settings.colors.remove'
  | 'settings.fonts'
  | 'settings.fonts.add'
  | 'settings.fonts.name'
  | 'settings.fonts.family'
  | 'settings.fonts.fallback'
  | 'settings.fonts.weights'
  | 'settings.fonts.remove'
  | 'settings.typography'
  | 'settings.typography.heading'
  | 'settings.typography.body'
  | 'settings.typography.accent'
  | 'settings.typography.role'
  | 'settings.typography.role.h1'
  | 'settings.typography.role.h2'
  | 'settings.typography.role.h3'
  | 'settings.typography.role.h4'
  | 'settings.typography.role.h5'
  | 'settings.typography.role.h6'
  | 'settings.typography.role.body'
  | 'settings.typography.role.button'
  | 'settings.layout'
  | 'settings.layout.containerWidth'
  | 'settings.layout.sectionGap'
  | 'settings.layout.tabletBreakpoint'
  | 'settings.layout.mobileBreakpoint'
  | 'settings.layout.borderRadius'
  | 'editor.save'
  | 'editor.saving'
  | 'editor.saved'
  | 'editor.load'
  | 'editor.error.load'
  | 'editor.error.save'
  | 'editor.undo'
  | 'editor.redo'
  | 'editor.canvas.empty'
  | 'editor.canvas.label'
  | 'editor.canvas.select'
  | 'editor.canvas.selectBlock'
  | 'editor.canvas.emptyContainer'
  | 'editor.skipToCanvas'
  | 'editor.device.desktop'
  | 'editor.device.tablet'
  | 'editor.device.mobile'
  | 'editor.device.label'
  | 'properties.panelLabel'
  | 'properties.selectBlock'
  | 'properties.tabs.content'
  | 'properties.tabs.style'
  | 'properties.tabs.advanced'
  | 'properties.noEditor'
  | 'properties.backgroundColor'
  | 'properties.textColor'
  | 'properties.padding'
  | 'properties.anchorId'
  | 'properties.customClass'
  | 'properties.deleteBlock'
  | 'properties.containerHint'
  | 'blocks.hero.title'
  | 'blocks.hero.titlePlaceholder'
  | 'blocks.hero.subtitle'
  | 'blocks.hero.subtitlePlaceholder'
  | 'blocks.hero.ctaText'
  | 'blocks.hero.ctaTextPlaceholder'
  | 'blocks.hero.ctaUrl'
  | 'blocks.hero.ctaUrlPlaceholder'
  | 'blocks.features.title'
  | 'blocks.features.titlePlaceholder'
  | 'blocks.features.subtitle'
  | 'blocks.features.subtitlePlaceholder'
  | 'blocks.features.items'
  | 'blocks.features.itemTitle'
  | 'blocks.features.itemDescription'
  | 'blocks.features.itemIcon'
  | 'blocks.navbar.primaryNav'
  | 'blocks.navbar.menu'
  | 'blocks.carousel.region'
  | 'blockPalette.title'
  | 'blockPalette.add'
  | 'blockPalette.addBlock'
  | 'blockPalette.meta'
  | 'repeater.add'
  | 'repeater.addShort'
  | 'repeater.empty'
  | 'repeater.item'
  | 'repeater.moveUp'
  | 'repeater.moveDown'
  | 'repeater.remove'
  | 'schema.urlPlaceholder'
  | 'schema.richtextPlaceholder'
  | 'schema.imageUrl'
  | 'schema.imageAlt'
  | 'schema.imageWidth'
  | 'schema.imageHeight'
  | 'schema.chooseFromLibrary'
  | 'media.title'
  | 'media.close'
  | 'media.empty'
  | 'media.url'
  | 'media.alt'
  | 'media.width'
  | 'media.height'
  | 'media.add'
  | 'media.select'
  | 'media.upload'
  | 'media.noUpload'
  | 'media.error'
  | 'media.remove'
  | 'icon.none'
  | 'validation.summary'
  | 'validation.invalidField'
  | 'validation.invalidScheme'
  | 'validation.invalidImage'
  | 'validation.invalidHeading'
  | 'validation.invalidClass'
  | 'validation.invalidLength'
  | 'validation.invalidColor'
  | 'validation.unknownProperty'
  | 'validation.duplicateBlock'
  | 'validation.invalidRichtext'
  | 'validation.invalidPage';

export type Locale = 'en' | 'es';

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    'settings.title': 'Global Site Settings',
    'settings.colors': 'Colors',
    'settings.colors.add': 'Add Color',
    'settings.colors.name': 'Color Name',
    'settings.colors.value': 'Color Value',
    'settings.colors.remove': 'Remove Color',
    'settings.fonts': 'Fonts',
    'settings.fonts.add': 'Add Font',
    'settings.fonts.name': 'Font Name',
    'settings.fonts.family': 'Font Family',
    'settings.fonts.fallback': 'Fallback Font',
    'settings.fonts.weights': 'Weights',
    'settings.fonts.remove': 'Remove Font',
    'settings.typography': 'Typography Presets',
    'settings.typography.heading': 'Heading Preset',
    'settings.typography.body': 'Body Preset',
    'settings.typography.accent': 'Accent Preset',
    'settings.typography.role': 'Global role',
    'settings.typography.role.h1': 'H1',
    'settings.typography.role.h2': 'H2',
    'settings.typography.role.h3': 'H3',
    'settings.typography.role.h4': 'H4',
    'settings.typography.role.h5': 'H5',
    'settings.typography.role.h6': 'H6',
    'settings.typography.role.body': 'Body',
    'settings.typography.role.button': 'Button',
    'settings.layout': 'Layout & Spacing',
    'settings.layout.containerWidth': 'Container Max Width (px)',
    'settings.layout.sectionGap': 'Section Gap',
    'settings.layout.tabletBreakpoint': 'Tablet Breakpoint (px)',
    'settings.layout.mobileBreakpoint': 'Mobile Breakpoint (px)',
    'settings.layout.borderRadius': 'Border Radius',
    'editor.save': 'Save Page',
    'editor.saving': 'Saving...',
    'editor.saved': 'Page saved successfully',
    'editor.load': 'Load Page',
    'editor.error.load': 'Failed to load page data',
    'editor.error.save': 'Failed to save page data',
    'editor.undo': 'Undo',
    'editor.redo': 'Redo',
    'editor.canvas.empty': 'Start designing by adding blocks',
    'editor.canvas.label': 'Page canvas',
    'editor.canvas.select': 'Select',
    'editor.canvas.selectBlock': 'Select {type} block',
    'editor.canvas.emptyContainer': 'Select this container and add blocks from the palette',
    'editor.skipToCanvas': 'Skip to canvas',
    'editor.device.desktop': 'Desktop',
    'editor.device.tablet': 'Tablet',
    'editor.device.mobile': 'Mobile',
    'editor.device.label': 'Device preview',
    'properties.panelLabel': 'Properties Panel',
    'properties.selectBlock': 'Select a block to edit its properties',
    'properties.tabs.content': 'Content',
    'properties.tabs.style': 'Style',
    'properties.tabs.advanced': 'Advanced',
    'properties.noEditor': 'No editor available for this block type.',
    'properties.backgroundColor': 'Background Color',
    'properties.textColor': 'Text Color',
    'properties.padding': 'Padding',
    'properties.anchorId': 'Anchor ID',
    'properties.customClass': 'Custom CSS Classes',
    'properties.deleteBlock': 'Delete Block',
    'properties.containerHint': 'With this container selected, add blocks from the palette.',
    'blocks.hero.title': 'Title',
    'blocks.hero.titlePlaceholder': 'Enter headline...',
    'blocks.hero.subtitle': 'Subtitle',
    'blocks.hero.subtitlePlaceholder': 'Enter supporting text...',
    'blocks.hero.ctaText': 'Button Text',
    'blocks.hero.ctaTextPlaceholder': 'e.g. Get Started',
    'blocks.hero.ctaUrl': 'Button URL',
    'blocks.hero.ctaUrlPlaceholder': 'https://... or #anchor',
    'blocks.features.title': 'Section Title',
    'blocks.features.titlePlaceholder': 'e.g. Why Train With Us',
    'blocks.features.subtitle': 'Subtitle',
    'blocks.features.subtitlePlaceholder': 'e.g. Top-tier coaching and modern facilities...',
    'blocks.features.items': 'Features List',
    'blocks.features.itemTitle': 'Title',
    'blocks.features.itemDescription': 'Description',
    'blocks.features.itemIcon': 'Icon',
    'blocks.navbar.primaryNav': 'Primary',
    'blocks.navbar.menu': 'Menu',
    'blocks.carousel.region': 'Carousel',
    'blockPalette.title': 'Blocks',
    'blockPalette.add': 'Add',
    'blockPalette.addBlock': 'Add {name} block',
    'blockPalette.meta': '{category} · {count} fields',
    'repeater.add': 'Add item',
    'repeater.addShort': '+ Add',
    'repeater.empty': 'No items',
    'repeater.item': 'Item {index}',
    'repeater.moveUp': 'Move item {index} up',
    'repeater.moveDown': 'Move item {index} down',
    'repeater.remove': 'Remove item {index}',
    'schema.urlPlaceholder': 'https://...',
    'schema.richtextPlaceholder': 'Plain text; rich formatting is preserved only when untouched',
    'schema.imageUrl': 'URL',
    'schema.imageAlt': 'Alt',
    'schema.imageWidth': 'Width',
    'schema.imageHeight': 'Height',
    'schema.chooseFromLibrary': 'Choose from library',
    'media.title': 'Media library',
    'media.close': 'Close',
    'media.empty': 'No media yet.',
    'media.url': 'Image URL',
    'media.alt': 'Alt text',
    'media.width': 'Width',
    'media.height': 'Height',
    'media.add': 'Add image',
    'media.select': 'Use image',
    'media.upload': 'Upload image',
    'media.noUpload': 'Configure a MediaAdapter with upload support to upload files.',
    'media.error': 'Could not add the image.',
    'media.remove': 'Remove image',
    'icon.none': '(None)',
    'validation.summary': '{count} field(s) need attention before saving',
    'validation.invalidField': 'Check this field.',
    'validation.invalidScheme': 'Use a valid https:// URL.',
    'validation.invalidImage': 'Use an https:// image with alt text, width and height.',
    'validation.invalidHeading':
      'Fix the heading level; the page needs one h1 and no skipped levels.',
    'validation.invalidClass': 'Use valid CSS class names.',
    'validation.invalidLength': 'The value is outside the allowed range.',
    'validation.invalidColor': 'Use a valid CSS color.',
    'validation.unknownProperty': 'This value is not allowed.',
    'validation.duplicateBlock': 'Two blocks share the same id.',
    'validation.invalidRichtext': 'The rich text content is not valid.',
    'validation.invalidPage': 'The page could not be validated.',
  },
  es: {
    'settings.title': 'Configuración Global del Sitio',
    'settings.colors': 'Colores',
    'settings.colors.add': 'Añadir Color',
    'settings.colors.name': 'Nombre del Color',
    'settings.colors.value': 'Valor del Color',
    'settings.colors.remove': 'Eliminar Color',
    'settings.fonts': 'Tipografías',
    'settings.fonts.add': 'Añadir Tipografía',
    'settings.fonts.name': 'Nombre de Tipografía',
    'settings.fonts.family': 'Familia Tipográfica',
    'settings.fonts.fallback': 'Tipografía de Respaldo',
    'settings.fonts.weights': 'Pesos',
    'settings.fonts.remove': 'Eliminar Tipografía',
    'settings.typography': 'Ajustes de Tipografía',
    'settings.typography.heading': 'Encabezados',
    'settings.typography.body': 'Cuerpo de Texto',
    'settings.typography.accent': 'Texto de Acento',
    'settings.typography.role': 'Rol global',
    'settings.typography.role.h1': 'H1',
    'settings.typography.role.h2': 'H2',
    'settings.typography.role.h3': 'H3',
    'settings.typography.role.h4': 'H4',
    'settings.typography.role.h5': 'H5',
    'settings.typography.role.h6': 'H6',
    'settings.typography.role.body': 'Cuerpo',
    'settings.typography.role.button': 'Botón',
    'settings.layout': 'Diseño y Espaciado',
    'settings.layout.containerWidth': 'Ancho Máximo de Contenedor (px)',
    'settings.layout.sectionGap': 'Separación entre Secciones',
    'settings.layout.tabletBreakpoint': 'Punto de Corte Tablet (px)',
    'settings.layout.mobileBreakpoint': 'Punto de Corte Móvil (px)',
    'settings.layout.borderRadius': 'Radio de Borde',
    'editor.save': 'Guardar Página',
    'editor.saving': 'Guardando...',
    'editor.saved': 'Página guardada con éxito',
    'editor.load': 'Cargar Página',
    'editor.error.load': 'Error al cargar los datos de la página',
    'editor.error.save': 'Error al guardar los datos de la página',
    'editor.undo': 'Deshacer',
    'editor.redo': 'Rehacer',
    'editor.canvas.empty': 'Comienza a diseñar agregando bloques',
    'editor.canvas.label': 'Lienzo de página',
    'editor.canvas.select': 'Seleccionar',
    'editor.canvas.selectBlock': 'Seleccionar bloque {type}',
    'editor.canvas.emptyContainer': 'Selecciona este contenedor y añade bloques desde la paleta',
    'editor.skipToCanvas': 'Ir al lienzo',
    'editor.device.desktop': 'Escritorio',
    'editor.device.tablet': 'Tablet',
    'editor.device.mobile': 'Móvil',
    'editor.device.label': 'Vista por dispositivo',
    'properties.panelLabel': 'Panel de Propiedades',
    'properties.selectBlock': 'Selecciona un bloque para editar sus propiedades',
    'properties.tabs.content': 'Contenido',
    'properties.tabs.style': 'Estilo',
    'properties.tabs.advanced': 'Avanzado',
    'properties.noEditor': 'No hay editor disponible para este tipo de bloque.',
    'properties.backgroundColor': 'Color de Fondo',
    'properties.textColor': 'Color de Texto',
    'properties.padding': 'Relleno',
    'properties.anchorId': 'ID de Ancla',
    'properties.customClass': 'Clases CSS Personalizadas',
    'properties.deleteBlock': 'Eliminar Bloque',
    'properties.containerHint': 'Con este contenedor seleccionado, añade bloques desde la paleta.',
    'blocks.hero.title': 'Título',
    'blocks.hero.titlePlaceholder': 'Escribe el titular...',
    'blocks.hero.subtitle': 'Subtítulo',
    'blocks.hero.subtitlePlaceholder': 'Escribe el texto de apoyo...',
    'blocks.hero.ctaText': 'Texto del Botón',
    'blocks.hero.ctaTextPlaceholder': 'Ej. Comenzar',
    'blocks.hero.ctaUrl': 'URL del Botón',
    'blocks.hero.ctaUrlPlaceholder': 'https://... o #ancla',
    'blocks.features.title': 'Título de Sección',
    'blocks.features.titlePlaceholder': 'Ej. Por qué entrenar con nosotros',
    'blocks.features.subtitle': 'Subtítulo',
    'blocks.features.subtitlePlaceholder':
      'Ej. Entrenadores de primer nivel e instalaciones modernas...',
    'blocks.features.items': 'Lista de Características',
    'blocks.features.itemTitle': 'Título',
    'blocks.features.itemDescription': 'Descripción',
    'blocks.features.itemIcon': 'Icono',
    'blocks.navbar.primaryNav': 'Principal',
    'blocks.navbar.menu': 'Menú',
    'blocks.carousel.region': 'Carrusel',
    'blockPalette.title': 'Bloques',
    'blockPalette.add': 'Añadir',
    'blockPalette.addBlock': 'Añadir bloque {name}',
    'blockPalette.meta': '{category} · {count} campos',
    'repeater.add': 'Añadir elemento',
    'repeater.addShort': '+ Añadir',
    'repeater.empty': 'Sin elementos',
    'repeater.item': 'Elemento {index}',
    'repeater.moveUp': 'Mover elemento {index} arriba',
    'repeater.moveDown': 'Mover elemento {index} abajo',
    'repeater.remove': 'Eliminar elemento {index}',
    'schema.urlPlaceholder': 'https://...',
    'schema.richtextPlaceholder':
      'Texto plano; el formato enriquecido solo se conserva si no se edita',
    'schema.imageUrl': 'URL',
    'schema.imageAlt': 'Texto alternativo',
    'schema.imageWidth': 'Ancho',
    'schema.imageHeight': 'Alto',
    'schema.chooseFromLibrary': 'Elegir de la biblioteca',
    'media.title': 'Biblioteca de medios',
    'media.close': 'Cerrar',
    'media.empty': 'Todavía no hay imágenes.',
    'media.url': 'URL de imagen',
    'media.alt': 'Texto alternativo',
    'media.width': 'Ancho',
    'media.height': 'Alto',
    'media.add': 'Añadir imagen',
    'media.select': 'Usar imagen',
    'media.upload': 'Subir imagen',
    'media.noUpload': 'Configura un MediaAdapter con subida para subir archivos.',
    'media.error': 'No se pudo añadir la imagen.',
    'media.remove': 'Eliminar imagen',
    'icon.none': '(Ninguno)',
    'validation.summary': '{count} campo(s) requieren atención antes de guardar',
    'validation.invalidField': 'Revisa este campo.',
    'validation.invalidScheme': 'Usa una URL https:// válida.',
    'validation.invalidImage': 'Usa una imagen https:// con texto alternativo, ancho y alto.',
    'validation.invalidHeading':
      'Corrige el nivel de encabezado; la página necesita un h1 y sin saltos.',
    'validation.invalidClass': 'Usa nombres de clase CSS válidos.',
    'validation.invalidLength': 'El valor está fuera del rango permitido.',
    'validation.invalidColor': 'Usa un color CSS válido.',
    'validation.unknownProperty': 'Este valor no está permitido.',
    'validation.duplicateBlock': 'Dos bloques comparten el mismo id.',
    'validation.invalidRichtext': 'El contenido de texto enriquecido no es válido.',
    'validation.invalidPage': 'No se pudo validar la página.',
  },
};

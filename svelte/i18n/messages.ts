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
  | 'properties.deleteBlock';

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
  },
};

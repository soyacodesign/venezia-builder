// svelte/i18n/schemaLabels.ts
//
// Block schemas are data and keep their English source labels. This module maps
// that metadata to the active locale without touching `core/` or the saved
// content. Keys are the English source strings so an unknown label falls back
// safely instead of rendering an empty string.
import type { Locale } from './messages';
import { localeState } from './locale.svelte';

type Translations = Record<string, Record<Locale, string>>;
type LocaleText = Partial<Record<Locale, string>>;
type ExternalLabelList = Array<{ source: string; translations: LocaleText }>;

export interface SchemaLabelTranslations {
  blocks?: Record<string, LocaleText>;
  categories?: Record<string, LocaleText>;
  properties?: Record<string, LocaleText>;
}

const externalBlockLabels: ExternalLabelList = [];
const externalCategoryLabels: ExternalLabelList = [];
const externalPropertyLabels: ExternalLabelList = [];

/**
 * Registers translations for schema metadata (block labels, categories and
 * property labels), keyed by their English source string. Entries take
 * precedence over built-in translations and return to fallback on dispose.
 */
export function registerSchemaLabels(translations: SchemaLabelTranslations): () => void {
  const added: Array<{
    list: ExternalLabelList;
    entry: { source: string; translations: LocaleText };
  }> = [];

  const add = (list: ExternalLabelList, source: string, value: LocaleText | undefined): void => {
    if (!value) return;
    const entry = { source, translations: { ...value } };
    list.push(entry);
    added.push({ list, entry });
  };
  for (const [source, value] of Object.entries(translations.blocks ?? {})) {
    add(externalBlockLabels, source, value);
  }
  for (const [source, value] of Object.entries(translations.categories ?? {})) {
    add(externalCategoryLabels, source, value);
  }
  for (const [source, value] of Object.entries(translations.properties ?? {})) {
    add(externalPropertyLabels, source, value);
  }
  localeState.revision += 1;

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    for (let index = added.length - 1; index >= 0; index -= 1) {
      const item = added[index]!;
      const position = item.list.indexOf(item.entry);
      if (position >= 0) item.list.splice(position, 1);
    }
    localeState.revision += 1;
  };
}

function pickExternal(list: ExternalLabelList, source: string, locale: Locale): string | undefined {
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const item = list[index]!;
    if (item.source !== source) continue;
    const value = item.translations[locale];
    if (value !== undefined) return value;
  }
  return undefined;
}

export const blockLabelTranslations: Translations = {
  Hero: { en: 'Hero', es: 'Hero' },
  Features: { en: 'Features', es: 'Características' },
  FAQ: { en: 'FAQ', es: 'Preguntas Frecuentes' },
  Testimonials: { en: 'Testimonials', es: 'Testimonios' },
  'Pricing Plans': { en: 'Pricing Plans', es: 'Planes de Precios' },
  'Class Schedules': { en: 'Class Schedules', es: 'Horarios de Clases' },
  Gallery: { en: 'Gallery', es: 'Galería' },
  'Contact Info': { en: 'Contact Info', es: 'Información de Contacto' },
  'Lead Form': { en: 'Lead Form', es: 'Formulario de Contacto' },
  Heading: { en: 'Heading', es: 'Encabezado' },
  Text: { en: 'Text', es: 'Texto' },
  Button: { en: 'Button', es: 'Botón' },
  Image: { en: 'Image', es: 'Imagen' },
  Divider: { en: 'Divider', es: 'Separador' },
  Spacer: { en: 'Spacer', es: 'Espaciador' },
  Navbar: { en: 'Navbar', es: 'Barra de Navegación' },
  Columns: { en: 'Columns', es: 'Columnas' },
  Container: { en: 'Container', es: 'Contenedor' },
  'Icon Box': { en: 'Icon Box', es: 'Caja de Icono' },
  Carousel: { en: 'Carousel', es: 'Carrusel' },
  'CTA / Banner': { en: 'CTA / Banner', es: 'CTA / Banner' },
  Stats: { en: 'Stats', es: 'Estadísticas' },
  Team: { en: 'Team', es: 'Equipo' },
  'Icon List': { en: 'Icon List', es: 'Lista de Iconos' },
  'Image Box': { en: 'Image Box', es: 'Caja de Imagen' },
  Icon: { en: 'Icon', es: 'Icono' },
  'Social Icons': { en: 'Social Icons', es: 'Iconos Sociales' },
  Tabs: { en: 'Tabs', es: 'Pestañas' },
  Toggle: { en: 'Toggle', es: 'Desplegable' },
  Alert: { en: 'Alert', es: 'Alerta' },
  Progress: { en: 'Progress', es: 'Progreso' },
  'Star Rating': { en: 'Star Rating', es: 'Valoración con Estrellas' },
  Video: { en: 'Video', es: 'Vídeo' },
  Audio: { en: 'Audio', es: 'Audio' },
  Map: { en: 'Map', es: 'Mapa' },
};

export const categoryTranslations: Translations = {
  content: { en: 'content', es: 'contenido' },
  layout: { en: 'layout', es: 'diseño' },
  media: { en: 'media', es: 'medios' },
  form: { en: 'form', es: 'formulario' },
};

export const propertyLabelTranslations: Translations = {
  Title: { en: 'Title', es: 'Título' },
  Subtitle: { en: 'Subtitle', es: 'Subtítulo' },
  'Section Title': { en: 'Section Title', es: 'Título de Sección' },
  'Section Subtitle': { en: 'Section Subtitle', es: 'Subtítulo de Sección' },
  'Heading Level': { en: 'Heading Level', es: 'Nivel de Encabezado' },
  'Responsive layout': { en: 'Responsive layout', es: 'Diseño responsive' },
  Link: { en: 'Link', es: 'Enlace' },
  'Button Text': { en: 'Button Text', es: 'Texto del Botón' },
  'Button URL': { en: 'Button URL', es: 'URL del Botón' },
  'Feature Title': { en: 'Feature Title', es: 'Título de la Característica' },
  'Feature Items': { en: 'Feature Items', es: 'Elementos de Características' },
  'Feature Highlights': { en: 'Feature Highlights', es: 'Características Destacadas' },
  Icon: { en: 'Icon', es: 'Icono' },
  Description: { en: 'Description', es: 'Descripción' },
  'Gallery Images': { en: 'Gallery Images', es: 'Imágenes de Galería' },
  'Image URL': { en: 'Image URL', es: 'URL de Imagen' },
  'Alt Text': { en: 'Alt Text', es: 'Texto Alternativo' },
  Width: { en: 'Width', es: 'Ancho' },
  Height: { en: 'Height', es: 'Alto' },
  'Questions & Answers': { en: 'Questions & Answers', es: 'Preguntas y Respuestas' },
  Question: { en: 'Question', es: 'Pregunta' },
  Answer: { en: 'Answer', es: 'Respuesta' },
  'Testimonial Cards': { en: 'Testimonial Cards', es: 'Tarjetas de Testimonios' },
  Quote: { en: 'Quote', es: 'Cita' },
  'Author Name': { en: 'Author Name', es: 'Nombre del Autor' },
  'Role / Subtitle': { en: 'Role / Subtitle', es: 'Rol / Subtítulo' },
  'Plan Name': { en: 'Plan Name', es: 'Nombre del Plan' },
  Plans: { en: 'Plans', es: 'Planes' },
  Price: { en: 'Price', es: 'Precio' },
  'Billing Period': { en: 'Billing Period', es: 'Período de Facturación' },
  'Highlight Plan': { en: 'Highlight Plan', es: 'Destacar Plan' },
  'Opening Hours': { en: 'Opening Hours', es: 'Horario de Apertura' },
  Days: { en: 'Days', es: 'Días' },
  'Opens At': { en: 'Opens At', es: 'Abre a las' },
  'Closes At': { en: 'Closes At', es: 'Cierra a las' },
  'Time Slot': { en: 'Time Slot', es: 'Franja Horaria' },
  'Schedule Entries': { en: 'Schedule Entries', es: 'Entradas de Horario' },
  'Business Name': { en: 'Business Name', es: 'Nombre del Negocio' },
  Address: { en: 'Address', es: 'Dirección' },
  'Phone Number': { en: 'Phone Number', es: 'Teléfono' },
  'Email Address': { en: 'Email Address', es: 'Correo Electrónico' },
  'Class Name': { en: 'Class Name', es: 'Nombre de la Clase' },
  'Coach / Instructor': { en: 'Coach / Instructor', es: 'Entrenador / Instructor' },
  'Form Title': { en: 'Form Title', es: 'Título del Formulario' },
  'Form Subtitle': { en: 'Form Subtitle', es: 'Subtítulo del Formulario' },
  'Form Action URL (https only)': {
    en: 'Form Action URL (https only)',
    es: 'URL de Acción del Formulario (solo https)',
  },
  'Submit Button Label': { en: 'Submit Button Label', es: 'Texto del Botón de Envío' },
  'Redirect URL': { en: 'Redirect URL', es: 'URL de Redirección' },
  'Form Fields': { en: 'Form Fields', es: 'Campos del Formulario' },
  'Field Name': { en: 'Field Name', es: 'Nombre del Campo' },
  'Field Label': { en: 'Field Label', es: 'Etiqueta del Campo' },
  'Field Type (text, email, tel, textarea)': {
    en: 'Field Type (text, email, tel, textarea)',
    es: 'Tipo de Campo (text, email, tel, textarea)',
  },
  Required: { en: 'Required', es: 'Obligatorio' },
  'Subject Line': { en: 'Subject Line', es: 'Asunto' },
  Message: { en: 'Message', es: 'Mensaje' },
  'Your Name': { en: 'Your Name', es: 'Tu Nombre' },
  Text: { en: 'Text', es: 'Texto' },
  Align: { en: 'Align', es: 'Alineación' },
  Label: { en: 'Label', es: 'Etiqueta' },
  URL: { en: 'URL', es: 'URL' },
  Variant: { en: 'Variant', es: 'Variante' },
  Style: { en: 'Style', es: 'Estilo' },
  Size: { en: 'Size', es: 'Tamaño' },
  Brand: { en: 'Brand', es: 'Marca' },
  Links: { en: 'Links', es: 'Enlaces' },
  Sticky: { en: 'Sticky', es: 'Fijo' },
  Columns: { en: 'Columns', es: 'Columnas' },
  Image: { en: 'Image', es: 'Imagen' },
  Caption: { en: 'Caption', es: 'Leyenda' },
  Lightbox: { en: 'Lightbox', es: 'Lightbox' },
  Slides: { en: 'Slides', es: 'Diapositivas' },
  'Slides per view': { en: 'Slides per view', es: 'Diapositivas por vista' },
  'Slides per view tablet (0 = inherit)': {
    en: 'Slides per view tablet (0 = inherit)',
    es: 'Diapositivas por vista tablet (0 = heredar)',
  },
  'Slides per view mobile (0 = inherit)': {
    en: 'Slides per view mobile (0 = inherit)',
    es: 'Diapositivas por vista móvil (0 = heredar)',
  },
  Gap: { en: 'Gap', es: 'Espacio' },
  Autoplay: { en: 'Autoplay', es: 'Reproducción automática' },
  'Pause on hover': { en: 'Pause on hover', es: 'Pausar al pasar el cursor' },
  'Autoplay speed (ms)': { en: 'Autoplay speed (ms)', es: 'Velocidad de reproducción (ms)' },
  'Stats Items': { en: 'Stats Items', es: 'Elementos de Estadísticas' },
  Value: { en: 'Value', es: 'Valor' },
  'Team Members': { en: 'Team Members', es: 'Miembros del Equipo' },
  Name: { en: 'Name', es: 'Nombre' },
  Role: { en: 'Role', es: 'Rol' },
  'List Items': { en: 'List Items', es: 'Elementos de Lista' },
  'Social Links': { en: 'Social Links', es: 'Enlaces Sociales' },
  Tabs: { en: 'Tabs', es: 'Pestañas' },
  Content: { en: 'Content', es: 'Contenido' },
  'Open First Item': { en: 'Open First Item', es: 'Abrir Primer Elemento' },
  'Toggle Items': { en: 'Toggle Items', es: 'Elementos Desplegables' },
  'Alert Type': { en: 'Alert Type', es: 'Tipo de Alerta' },
  Rating: { en: 'Rating', es: 'Valoración' },
  'Video Source': { en: 'Video Source', es: 'Fuente de Vídeo' },
  'Video ID': { en: 'Video ID', es: 'ID de Vídeo' },
  'Map Source': { en: 'Map Source', es: 'Fuente de Mapa' },
  Latitude: { en: 'Latitude', es: 'Latitud' },
  Longitude: { en: 'Longitude', es: 'Longitud' },
  Zoom: { en: 'Zoom', es: 'Zoom' },
  'Video URL': { en: 'Video URL', es: 'URL de Vídeo' },
  'Audio URL': { en: 'Audio URL', es: 'URL de Audio' },
  'Poster URL': { en: 'Poster URL', es: 'URL del Póster' },
  'Captions URL': { en: 'Captions URL', es: 'URL de Subtítulos' },
  'Aspect Ratio': { en: 'Aspect Ratio', es: 'Relación de Aspecto' },
  'Accessible Label': { en: 'Accessible Label', es: 'Etiqueta Accesible' },
  Direction: { en: 'Direction', es: 'Dirección' },
  Navigation: { en: 'Navigation', es: 'Navegación' },
  'Arrows position': { en: 'Arrows position', es: 'Posición de flechas' },
  'Dots position': { en: 'Dots position', es: 'Posición de puntos' },
  'Arrows size': { en: 'Arrows size', es: 'Tamaño de flechas' },
  'Dots size': { en: 'Dots size', es: 'Tamaño de puntos' },
  'Space between dots': { en: 'Space between dots', es: 'Espacio entre puntos' },
  'Content Width': { en: 'Content Width', es: 'Ancho del Contenido' },
  'Min Height': { en: 'Min Height', es: 'Altura Mínima' },
  'Justify Content': { en: 'Justify Content', es: 'Contenido Justificado' },
  'Align Items': { en: 'Align Items', es: 'Alinear Elementos' },
  'Row Gap': { en: 'Row Gap', es: 'Hueco de Fila' },
  'Column Gap': { en: 'Column Gap', es: 'Hueco de Columna' },
  Wrap: { en: 'Wrap', es: 'Envoltura' },
  'Align Content': { en: 'Align Content', es: 'Alinear Contenido' },
};

function pick(map: Translations, external: ExternalLabelList, source: string): string {
  // Read the revision so Svelte updates when labels are registered.
  void localeState.revision;
  const locale = localeState.current;
  const externalValue = pickExternal(external, source, locale);
  if (externalValue !== undefined) return externalValue;
  const entry = map[source];
  if (!entry) return source;
  return entry[locale] ?? entry.en ?? source;
}

export function translateBlockLabel(label: string): string {
  return pick(blockLabelTranslations, externalBlockLabels, label);
}

export function translateCategory(category: string): string {
  return pick(categoryTranslations, externalCategoryLabels, category);
}

export function translatePropertyLabel(label: string): string {
  return pick(propertyLabelTranslations, externalPropertyLabels, label);
}

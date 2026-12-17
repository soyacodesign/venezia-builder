// svelte/editor.ts
// Editor-only entry: keeps the authoring runtime clearly separated from the
// renderer entry so consumers can import the editor without pulling publish
// helpers and vice versa (tree-shaking still works from the root entry).
export { default as EditorApp } from './editor/EditorApp.svelte';
export { default as PagePreview } from './preview/PagePreview.svelte';
export { default as RichText } from './components/RichText.svelte';
export { EditorStore } from './stores/editorStore.svelte';
export { LocalMediaAdapter } from './media/localMediaAdapter';
export {
  LocalPageRepository,
  createLocalPageRepository,
  type LocalPageRepositoryOptions,
} from '../adapters/localPageRepository';
export {
  SupabaseMediaAdapter,
  createSupabaseMediaAdapter,
  type SupabaseMediaAdapterOptions,
  type SupabaseStorageClientLike,
} from './media/supabaseMediaAdapter';
export type { MediaAdapter, MediaAsset } from './media/types';
export {
  blockRenderers,
  getBlockRenderer,
  registerBlockPack,
  getBlockEditor,
  BlockRegistryError,
  type BlockExtension,
  type BlockRendererProps,
  type BlockEditorProps,
} from './blocks/registry';
export {
  getLocale,
  setLocale,
  t,
  registerMessages,
  setTranslator,
  refreshTranslations,
} from './i18n';
export type {
  Locale,
  MessageKey,
  TranslationKey,
  TranslationParams,
  ExternalTranslator,
  ExternalMessages,
} from './i18n';
export { registerSchemaLabels, type SchemaLabelTranslations } from './i18n/schemaLabels';

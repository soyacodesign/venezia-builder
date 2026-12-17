import type { Component } from 'svelte';
import type { Block } from '../../core/types/block';
import type { BlockSchema } from '../../core/types/schema';
import type { AdvancedProps, StyleProps } from '../../core/types/styles';
import { BlockRegistryError, registerBlockSchemas } from '../../core/blocks/registry';

export { BlockRegistryError } from '../../core/blocks/registry';
import { registerCatalogBlock } from '../editor/widgetCatalog';
import { registerBlockCss } from './cssRegistry';
import HeroRenderer from './hero/HeroRenderer.svelte';
import FeaturesRenderer from './features/FeaturesRenderer.svelte';
import FaqRenderer from './faq/FaqRenderer.svelte';
import TestimonialsRenderer from './testimonials/TestimonialsRenderer.svelte';
import PlansRenderer from './plans/PlansRenderer.svelte';
import SchedulesRenderer from './schedules/SchedulesRenderer.svelte';
import GalleryRenderer from './gallery/GalleryRenderer.svelte';
import ContactInfoRenderer from './contact_info/ContactInfoRenderer.svelte';
import LeadFormRenderer from './lead_form/LeadFormRenderer.svelte';
import HeadingRenderer from './heading/HeadingRenderer.svelte';
import TextRenderer from './text/TextRenderer.svelte';
import ButtonRenderer from './button/ButtonRenderer.svelte';
import ImageRenderer from './image/ImageRenderer.svelte';
import DividerRenderer from './divider/DividerRenderer.svelte';
import SpacerRenderer from './spacer/SpacerRenderer.svelte';
import NavbarRenderer from './navbar/NavbarRenderer.svelte';
import ColumnsRenderer from './columns/ColumnsRenderer.svelte';
import ContainerRenderer from './container/ContainerRenderer.svelte';
import IconBoxRenderer from './icon_box/IconBoxRenderer.svelte';
import CarouselRenderer from './carousel/CarouselRenderer.svelte';
import CtaRenderer from './cta/CtaRenderer.svelte';
import StatsRenderer from './stats/StatsRenderer.svelte';
import TeamRenderer from './team/TeamRenderer.svelte';
import IconListRenderer from './icon_list/IconListRenderer.svelte';
import ImageBoxRenderer from './image_box/ImageBoxRenderer.svelte';
import IconRenderer from './icon/IconRenderer.svelte';
import SocialIconsRenderer from './social_icons/SocialIconsRenderer.svelte';
import TabsRenderer from './tabs/TabsRenderer.svelte';
import ToggleRenderer from './toggle/ToggleRenderer.svelte';
import AlertRenderer from './alert/AlertRenderer.svelte';
import ProgressRenderer from './progress/ProgressRenderer.svelte';
import StarRatingRenderer from './star_rating/StarRatingRenderer.svelte';
import VideoRenderer from './video/VideoRenderer.svelte';
import AudioRenderer from './audio/AudioRenderer.svelte';
import MapRenderer from './map/MapRenderer.svelte';

export const blockRenderers: Record<string, Component<Record<string, unknown>>> = {
  hero: HeroRenderer as unknown as Component<Record<string, unknown>>,
  features: FeaturesRenderer as unknown as Component<Record<string, unknown>>,
  faq: FaqRenderer as unknown as Component<Record<string, unknown>>,
  testimonials: TestimonialsRenderer as unknown as Component<Record<string, unknown>>,
  plans: PlansRenderer as unknown as Component<Record<string, unknown>>,
  schedules: SchedulesRenderer as unknown as Component<Record<string, unknown>>,
  gallery: GalleryRenderer as unknown as Component<Record<string, unknown>>,
  contact_info: ContactInfoRenderer as unknown as Component<Record<string, unknown>>,
  lead_form: LeadFormRenderer as unknown as Component<Record<string, unknown>>,
  heading: HeadingRenderer as unknown as Component<Record<string, unknown>>,
  text: TextRenderer as unknown as Component<Record<string, unknown>>,
  button: ButtonRenderer as unknown as Component<Record<string, unknown>>,
  image: ImageRenderer as unknown as Component<Record<string, unknown>>,
  divider: DividerRenderer as unknown as Component<Record<string, unknown>>,
  spacer: SpacerRenderer as unknown as Component<Record<string, unknown>>,
  navbar: NavbarRenderer as unknown as Component<Record<string, unknown>>,
  columns: ColumnsRenderer as unknown as Component<Record<string, unknown>>,
  container: ContainerRenderer as unknown as Component<Record<string, unknown>>,
  icon_box: IconBoxRenderer as unknown as Component<Record<string, unknown>>,
  carousel: CarouselRenderer as unknown as Component<Record<string, unknown>>,
  cta: CtaRenderer as unknown as Component<Record<string, unknown>>,
  stats: StatsRenderer as unknown as Component<Record<string, unknown>>,
  team: TeamRenderer as unknown as Component<Record<string, unknown>>,
  icon_list: IconListRenderer as unknown as Component<Record<string, unknown>>,
  image_box: ImageBoxRenderer as unknown as Component<Record<string, unknown>>,
  icon: IconRenderer as unknown as Component<Record<string, unknown>>,
  social_icons: SocialIconsRenderer as unknown as Component<Record<string, unknown>>,
  tabs: TabsRenderer as unknown as Component<Record<string, unknown>>,
  toggle: ToggleRenderer as unknown as Component<Record<string, unknown>>,
  alert: AlertRenderer as unknown as Component<Record<string, unknown>>,
  progress: ProgressRenderer as unknown as Component<Record<string, unknown>>,
  star_rating: StarRatingRenderer as unknown as Component<Record<string, unknown>>,
  video: VideoRenderer as unknown as Component<Record<string, unknown>>,
  audio: AudioRenderer as unknown as Component<Record<string, unknown>>,
  map: MapRenderer as unknown as Component<Record<string, unknown>>,
};

export function getBlockRenderer(type: string): Component<Record<string, unknown>> | undefined {
  return blockRenderers[type];
}

export interface BlockRendererProps {
  id?: string | undefined;
  content: Record<string, unknown>;
  styles?: StyleProps | undefined;
  advanced?: AdvancedProps | undefined;
  children?: Block[] | undefined;
}

export interface BlockEditorProps {
  content: Record<string, unknown>;
  onchange: (content: Record<string, unknown>) => void;
  errors?: ReadonlyMap<string, string> | undefined;
}

export interface BlockExtension {
  schema: BlockSchema;
  renderer: Component<BlockRendererProps>;
  css?: string | undefined;
  editor?: Component<BlockEditorProps> | undefined;
}

const blockEditors = new Map<string, Component<BlockEditorProps>>();

export function getBlockEditor(type: string): Component<BlockEditorProps> | undefined {
  return blockEditors.get(type);
}

/**
 * Registers an external block pack atomically (schema, renderer, optional CSS
 * and optional editor) and adds its blocks to the palette catalog. Built-in
 * block types and already registered types cannot be overridden. Returns a
 * disposer that removes exactly what this call registered.
 */
export function registerBlockPack(extensions: readonly BlockExtension[]): () => void {
  const typesInBatch = new Set<string>();
  for (const extension of extensions) {
    if (
      !extension ||
      typeof extension !== 'object' ||
      !extension.schema ||
      typeof extension.schema.type !== 'string'
    ) {
      throw new BlockRegistryError(
        'invalid_block_extension',
        'Block extension must provide a valid schema',
      );
    }
    const { schema, renderer, editor } = extension;
    if (typeof renderer !== 'function') {
      throw new BlockRegistryError(
        'invalid_block_extension',
        `Block "${schema.type}" needs a renderer component`,
      );
    }
    if (editor !== undefined && typeof editor !== 'function') {
      throw new BlockRegistryError(
        'invalid_block_extension',
        `Block "${schema.type}" has an invalid editor component`,
      );
    }
    if (
      typesInBatch.has(schema.type) ||
      Object.prototype.hasOwnProperty.call(blockRenderers, schema.type)
    ) {
      throw new BlockRegistryError(
        'block_type_exists',
        `Block type "${schema.type}" is already registered`,
      );
    }
    typesInBatch.add(schema.type);
  }

  const unregisterSchemas = registerBlockSchemas(extensions.map((extension) => extension.schema));
  const disposers: Array<() => void> = [];
  try {
    for (const extension of extensions) {
      const type = extension.schema.type;
      const renderer = extension.renderer as unknown as Component<Record<string, unknown>>;
      blockRenderers[type] = renderer;
      disposers.push(() => {
        if (blockRenderers[type] === renderer) delete blockRenderers[type];
      });

      disposers.push(registerBlockCss(type, extension.css));

      const editor = extension.editor;
      if (editor) {
        blockEditors.set(type, editor);
        disposers.push(() => {
          if (blockEditors.get(type) === editor) blockEditors.delete(type);
        });
      }

      disposers.push(registerCatalogBlock(extension.schema));
    }
  } catch (error) {
    for (const dispose of disposers.reverse()) dispose();
    unregisterSchemas();
    throw error;
  }

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    for (const dispose of disposers.reverse()) dispose();
    unregisterSchemas();
  };
}

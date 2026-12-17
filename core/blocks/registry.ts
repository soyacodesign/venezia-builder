// core/blocks/registry.ts
import type { BlockSchema, BlockType, PropertyType } from '../types/schema.js';
import { heroSchema } from './hero/schema.js';
import { featuresSchema } from './features/schema.js';
import { faqSchema } from './faq/schema.js';
import { testimonialsSchema } from './testimonials/schema.js';
import { plansSchema } from './plans/schema.js';
import { schedulesSchema } from './schedules/schema.js';
import { gallerySchema } from './gallery/schema.js';
import { contactInfoSchema } from './contact_info/schema.js';
import { leadFormSchema } from './lead_form/schema.js';
import { headingSchema } from './heading/schema.js';
import { textSchema } from './text/schema.js';
import { buttonSchema } from './button/schema.js';
import { imageSchema } from './image/schema.js';
import { dividerSchema } from './divider/schema.js';
import { spacerSchema } from './spacer/schema.js';
import { navbarSchema } from './navbar/schema.js';
import { columnsSchema } from './columns/schema.js';
import { containerSchema } from './container/schema.js';
import { iconBoxSchema } from './icon_box/schema.js';
import { carouselSchema } from './carousel/schema.js';
import { ctaSchema } from './cta/schema.js';
import { statsSchema } from './stats/schema.js';
import { teamSchema } from './team/schema.js';
import { iconListSchema } from './icon_list/schema.js';
import { imageBoxSchema } from './image_box/schema.js';
import { iconSchema } from './icon/schema.js';
import { socialIconsSchema } from './social_icons/schema.js';
import { tabsSchema } from './tabs/schema.js';
import { toggleSchema } from './toggle/schema.js';
import { alertSchema } from './alert/schema.js';
import { progressSchema } from './progress/schema.js';
import { starRatingSchema } from './star_rating/schema.js';
import { videoSchema } from './video/schema.js';
import { audioSchema } from './audio/schema.js';
import { mapSchema } from './map/schema.js';

export const blockRegistry: Record<BlockType, BlockSchema | undefined> = {
  hero: heroSchema,
  features: featuresSchema,
  plans: plansSchema,
  schedules: schedulesSchema,
  gallery: gallerySchema,
  testimonials: testimonialsSchema,
  lead_form: leadFormSchema,
  contact_info: contactInfoSchema,
  faq: faqSchema,
  heading: headingSchema,
  text: textSchema,
  button: buttonSchema,
  image: imageSchema,
  divider: dividerSchema,
  spacer: spacerSchema,
  navbar: navbarSchema,
  columns: columnsSchema,
  container: containerSchema,
  icon_box: iconBoxSchema,
  carousel: carouselSchema,
  cta: ctaSchema,
  stats: statsSchema,
  team: teamSchema,
  icon_list: iconListSchema,
  image_box: imageBoxSchema,
  icon: iconSchema,
  social_icons: socialIconsSchema,
  tabs: tabsSchema,
  toggle: toggleSchema,
  alert: alertSchema,
  progress: progressSchema,
  star_rating: starRatingSchema,
  video: videoSchema,
  audio: audioSchema,
  map: mapSchema,
};

export type BlockRegistryErrorCode =
  'invalid_block_schema' | 'invalid_block_extension' | 'block_type_exists';

export class BlockRegistryError extends Error {
  readonly code: BlockRegistryErrorCode;

  constructor(code: BlockRegistryErrorCode, message: string) {
    super(message);
    this.name = 'BlockRegistryError';
    this.code = code;
  }
}

export type BlockSchemaLookup = (type: string) => BlockSchema | undefined;

const BLOCK_TYPE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;
const PROPERTY_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const BLOCK_CATEGORIES: ReadonlySet<string> = new Set(['layout', 'content', 'media', 'form']);
const PROPERTY_TYPES: ReadonlySet<string> = new Set<PropertyType>([
  'text',
  'textarea',
  'number',
  'url',
  'icon',
  'token-or-color',
  'typography',
  'spacing',
  'border',
  'length',
  'select',
  'boolean',
  'image',
  'richtext',
  'container-responsive',
  'repeater',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertValidProperty(property: unknown, type: string, path: string): void {
  if (!isPlainObject(property)) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" has an invalid property at ${path}`,
    );
  }
  const name = property['name'];
  if (typeof name !== 'string' || !PROPERTY_NAME_PATTERN.test(name)) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" has an invalid property name at ${path}`,
    );
  }
  const propertyType = property['type'];
  if (typeof propertyType !== 'string' || !PROPERTY_TYPES.has(propertyType)) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" property "${name}" has an unknown type`,
    );
  }
  if (typeof property['label'] !== 'string' || property['label'].trim().length === 0) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" property "${name}" needs a non-empty label`,
    );
  }
  if (propertyType === 'repeater') {
    const itemFields = property['itemFields'];
    if (!Array.isArray(itemFields) || itemFields.length === 0) {
      throw new BlockRegistryError(
        'invalid_block_schema',
        `Block "${type}" repeater "${name}" needs itemFields`,
      );
    }
    itemFields.forEach((field, index) => {
      const fieldType = isPlainObject(field) ? field['type'] : undefined;
      if (fieldType === 'repeater') {
        throw new BlockRegistryError(
          'invalid_block_schema',
          `Block "${type}" repeater "${name}" cannot nest repeaters`,
        );
      }
      assertValidProperty(field, type, `${path}.${name}.itemFields[${index}]`);
    });
  }
}

function assertValidBlockSchema(schema: unknown): asserts schema is BlockSchema {
  if (!isPlainObject(schema)) {
    throw new BlockRegistryError('invalid_block_schema', 'Block schema must be a plain object');
  }
  const type = schema['type'];
  if (typeof type !== 'string' || !BLOCK_TYPE_PATTERN.test(type)) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      'Block type must match ^[a-z][a-z0-9_]{0,63}$',
    );
  }
  if (typeof schema['label'] !== 'string' || schema['label'].trim().length === 0) {
    throw new BlockRegistryError('invalid_block_schema', `Block "${type}" needs a non-empty label`);
  }
  if (typeof schema['icon'] !== 'string' || schema['icon'].trim().length === 0) {
    throw new BlockRegistryError('invalid_block_schema', `Block "${type}" needs a non-empty icon`);
  }
  const category = schema['category'];
  if (typeof category !== 'string' || !BLOCK_CATEGORIES.has(category)) {
    throw new BlockRegistryError('invalid_block_schema', `Block "${type}" has an invalid category`);
  }
  const properties = schema['properties'];
  if (!Array.isArray(properties)) {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" needs a properties array`,
    );
  }
  const seenNames = new Set<string>();
  properties.forEach((property, index) => {
    assertValidProperty(property, type, `properties[${index}]`);
    const name = (property as { name: string }).name;
    if (seenNames.has(name)) {
      throw new BlockRegistryError(
        'invalid_block_schema',
        `Block "${type}" has a duplicate property "${name}"`,
      );
    }
    seenNames.add(name);
  });
  if (!isPlainObject(schema['defaults'])) {
    throw new BlockRegistryError('invalid_block_schema', `Block "${type}" needs a defaults object`);
  }
  if (schema['allowsChildren'] !== undefined && typeof schema['allowsChildren'] !== 'boolean') {
    throw new BlockRegistryError(
      'invalid_block_schema',
      `Block "${type}" has an invalid allowsChildren flag`,
    );
  }
}

const registeredBlockSchemas = new Map<string, BlockSchema>();

function getBuiltinBlockSchema(type: string): BlockSchema | undefined {
  if (Object.prototype.hasOwnProperty.call(blockRegistry, type)) {
    return blockRegistry[type as BlockType];
  }
  return undefined;
}

export function getBlockSchema(type: string): BlockSchema | undefined {
  return getBuiltinBlockSchema(type) ?? registeredBlockSchemas.get(type);
}

/**
 * Builds an isolated schema lookup from built-in blocks plus the supplied
 * extra schemas. Collisions with built-in or duplicate extra types fail closed.
 */
export function createBlockSchemaLookup(
  extraSchemas: readonly BlockSchema[] = [],
): BlockSchemaLookup {
  const extras = new Map<string, BlockSchema>();
  for (const schema of extraSchemas) {
    assertValidBlockSchema(schema);
    if (getBuiltinBlockSchema(schema.type) || extras.has(schema.type)) {
      throw new BlockRegistryError(
        'block_type_exists',
        `Block type "${schema.type}" is already registered`,
      );
    }
    extras.set(schema.type, schema);
  }
  return (type) => getBuiltinBlockSchema(type) ?? extras.get(type);
}

/**
 * Registers additional block schemas globally. Registration is atomic: if any
 * schema is invalid or collides with a built-in/registered type, nothing is
 * registered. Returns a disposer that removes the same schema instances.
 */
export function registerBlockSchemas(schemas: readonly BlockSchema[]): () => void {
  const accepted: BlockSchema[] = [];
  const batch = new Set<string>();
  for (const schema of schemas) {
    assertValidBlockSchema(schema);
    if (getBuiltinBlockSchema(schema.type) || registeredBlockSchemas.has(schema.type)) {
      throw new BlockRegistryError(
        'block_type_exists',
        `Block type "${schema.type}" is already registered`,
      );
    }
    if (batch.has(schema.type)) {
      throw new BlockRegistryError(
        'block_type_exists',
        `Block type "${schema.type}" is duplicated in the same registration`,
      );
    }
    batch.add(schema.type);
    accepted.push(schema);
  }
  for (const schema of accepted) {
    registeredBlockSchemas.set(schema.type, schema);
  }
  return () => {
    for (const schema of accepted) {
      if (registeredBlockSchemas.get(schema.type) === schema) {
        registeredBlockSchemas.delete(schema.type);
      }
    }
  };
}

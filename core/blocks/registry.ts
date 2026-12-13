// core/blocks/registry.ts
import type { BlockSchema, BlockType } from '../types/schema.js';
import { heroSchema } from './hero/schema.js';
import { featuresSchema } from './features/schema.js';
import { faqSchema } from './faq/schema.js';
import { testimonialsSchema } from './testimonials/schema.js';
import { plansSchema } from './plans/schema.js';
import { schedulesSchema } from './schedules/schema.js';
import { gallerySchema } from './gallery/schema.js';
import { contactInfoSchema } from './contact_info/schema.js';
import { leadFormSchema } from './lead_form/schema.js';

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
};

export function getBlockSchema(type: string): BlockSchema | undefined {
  if (Object.prototype.hasOwnProperty.call(blockRegistry, type)) {
    return blockRegistry[type as BlockType];
  }
  return undefined;
}

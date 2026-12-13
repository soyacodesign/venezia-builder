// core/blocks/registry.ts
import type { BlockSchema, BlockType } from '../types/schema';
import { heroSchema } from './hero/schema';
import { featuresSchema } from './features/schema';
import { faqSchema } from './faq/schema';
import { testimonialsSchema } from './testimonials/schema';
import { plansSchema } from './plans/schema';
import { schedulesSchema } from './schedules/schema';
import { gallerySchema } from './gallery/schema';
import { contactInfoSchema } from './contact_info/schema';
import { leadFormSchema } from './lead_form/schema';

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

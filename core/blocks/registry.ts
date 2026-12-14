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
};

export function getBlockSchema(type: string): BlockSchema | undefined {
  if (Object.prototype.hasOwnProperty.call(blockRegistry, type)) {
    return blockRegistry[type as BlockType];
  }
  return undefined;
}

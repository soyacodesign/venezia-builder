import type { Component } from 'svelte';
import HeroRenderer from './hero/HeroRenderer.svelte';
import FeaturesRenderer from './features/FeaturesRenderer.svelte';
import FaqRenderer from './faq/FaqRenderer.svelte';
import TestimonialsRenderer from './testimonials/TestimonialsRenderer.svelte';
import PlansRenderer from './plans/PlansRenderer.svelte';
import SchedulesRenderer from './schedules/SchedulesRenderer.svelte';
import GalleryRenderer from './gallery/GalleryRenderer.svelte';
import ContactInfoRenderer from './contact_info/ContactInfoRenderer.svelte';
import LeadFormRenderer from './lead_form/LeadFormRenderer.svelte';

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
};

export function getBlockRenderer(type: string): Component<Record<string, unknown>> | undefined {
  return blockRenderers[type];
}

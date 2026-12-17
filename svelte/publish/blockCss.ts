// svelte/publish/blockCss.ts
//
// Public helper for the publish flow: returns the plain CSS required by a page
// without reading files from disk. Vite consumers get the stylesheets inlined
// at build time through `?raw` imports.
import type { ValidatedPage } from '../../core/types/page';
import type { BlockType } from '../../core/types/schema';
import { flattenBlocks } from '../../core/page/flattenBlocks.js';
import sharedCss from '../blocks/shared.styles.css?raw';
import contactInfoCss from '../blocks/contact_info/contact_info.styles.css?raw';
import faqCss from '../blocks/faq/faq.styles.css?raw';
import featuresCss from '../blocks/features/features.styles.css?raw';
import galleryCss from '../blocks/gallery/gallery.styles.css?raw';
import heroCss from '../blocks/hero/hero.styles.css?raw';
import leadFormCss from '../blocks/lead_form/lead_form.styles.css?raw';
import plansCss from '../blocks/plans/plans.styles.css?raw';
import schedulesCss from '../blocks/schedules/schedules.styles.css?raw';
import testimonialsCss from '../blocks/testimonials/testimonials.styles.css?raw';
import headingCss from '../blocks/heading/heading.styles.css?raw';
import textCss from '../blocks/text/text.styles.css?raw';
import buttonCss from '../blocks/button/button.styles.css?raw';
import imageCss from '../blocks/image/image.styles.css?raw';
import dividerCss from '../blocks/divider/divider.styles.css?raw';
import spacerCss from '../blocks/spacer/spacer.styles.css?raw';
import navbarCss from '../blocks/navbar/navbar.styles.css?raw';
import columnsCss from '../blocks/columns/columns.styles.css?raw';
import containerCss from '../blocks/container/container.styles.css?raw';
import iconBoxCss from '../blocks/icon_box/icon_box.styles.css?raw';
import carouselCss from '../blocks/carousel/carousel.styles.css?raw';
import ctaCss from '../blocks/cta/cta.styles.css?raw';
import statsCss from '../blocks/stats/stats.styles.css?raw';
import teamCss from '../blocks/team/team.styles.css?raw';
import iconListCss from '../blocks/icon_list/icon_list.styles.css?raw';
import imageBoxCss from '../blocks/image_box/image_box.styles.css?raw';
import iconCss from '../blocks/icon/icon.styles.css?raw';
import socialIconsCss from '../blocks/social_icons/social_icons.styles.css?raw';
import tabsCss from '../blocks/tabs/tabs.styles.css?raw';
import toggleCss from '../blocks/toggle/toggle.styles.css?raw';
import alertCss from '../blocks/alert/alert.styles.css?raw';
import progressCss from '../blocks/progress/progress.styles.css?raw';
import starRatingCss from '../blocks/star_rating/star_rating.styles.css?raw';
import videoCss from '../blocks/video/video.styles.css?raw';
import audioCss from '../blocks/audio/audio.styles.css?raw';
import mapCss from '../blocks/map/map.styles.css?raw';
import typographyCss from '../blocks/typography.styles.css?raw';
import { getRegisteredBlockCss } from '../blocks/cssRegistry';

export const blockCssByType: Record<BlockType, string> = {
  hero: heroCss,
  features: featuresCss,
  faq: faqCss,
  testimonials: testimonialsCss,
  plans: plansCss,
  schedules: schedulesCss,
  gallery: galleryCss,
  contact_info: contactInfoCss,
  lead_form: leadFormCss,
  heading: headingCss,
  text: textCss,
  button: buttonCss,
  image: imageCss,
  divider: dividerCss,
  spacer: spacerCss,
  navbar: navbarCss,
  columns: columnsCss,
  container: containerCss,
  icon_box: iconBoxCss,
  carousel: carouselCss,
  cta: ctaCss,
  stats: statsCss,
  team: teamCss,
  icon_list: iconListCss,
  image_box: imageBoxCss,
  icon: iconCss,
  social_icons: socialIconsCss,
  tabs: tabsCss,
  toggle: toggleCss,
  alert: alertCss,
  progress: progressCss,
  star_rating: starRatingCss,
  video: videoCss,
  audio: audioCss,
  map: mapCss,
};

export function getBlockCss(types: Iterable<string>): string {
  const parts: string[] = [];
  const shared = sharedCss.trim();
  if (shared) parts.push(shared);
  const typography = typographyCss.trim();
  if (typography) parts.push(typography);

  const seen = new Set<string>();
  for (const type of types) {
    if (seen.has(type)) continue;
    seen.add(type);

    const css = blockCssByType[type as BlockType] ?? getRegisteredBlockCss(type);
    if (css && css.trim()) parts.push(css.trim());
  }

  return parts.join('\n\n');
}

export function getPageBlockCss(page: Pick<ValidatedPage, 'blocks'>): string {
  return getBlockCss(flattenBlocks(page.blocks).map((block) => block.type));
}

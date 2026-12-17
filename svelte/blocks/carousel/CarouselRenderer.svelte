<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { isCssLength } from '../../../core/security/cssValues';
  import { resolveHeadingLevel } from '../headingLevel';
  import { t } from '../../i18n';

  interface Slide {
    id?: string;
    title?: string;
    text?: string;
    imageUrl?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      slidesPerView?: number;
      slidesPerViewTablet?: number;
      slidesPerViewMobile?: number;
      gap?: string;
      autoplay?: boolean;
      pauseOnHover?: boolean;
      autoplaySpeed?: number;
      direction?: 'left' | 'right';
      items?: Slide[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const items = $derived(content.items ?? []);

  function boundNumber(value: number, low: number, high: number): number {
    if (value < low) return low;
    if (value > high) return high;
    return value;
  }

  function slidesValue(value: unknown, fallback: number): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    const rounded = Math.round(value);
    if (rounded <= 0) return fallback;
    return boundNumber(rounded, 1, 10);
  }

  const desktopSlides = $derived(slidesValue(content.slidesPerView, 3));
  const tabletSlides = $derived(
    typeof content.slidesPerViewTablet === 'number' && content.slidesPerViewTablet > 0
      ? slidesValue(content.slidesPerViewTablet, desktopSlides)
      : desktopSlides,
  );
  const mobileSlides = $derived(
    typeof content.slidesPerViewMobile === 'number' && content.slidesPerViewMobile > 0
      ? slidesValue(content.slidesPerViewMobile, tabletSlides)
      : tabletSlides,
  );
  const gap = $derived(
    typeof content.gap === 'string' && content.gap.length <= 32 && isCssLength(content.gap)
      ? content.gap
      : '1rem',
  );
  const autoplay = $derived(content.autoplay === true);
  const pauseOnHover = $derived(content.pauseOnHover !== false);
  const autoplaySpeed = $derived.by(() => {
    const raw = content.autoplaySpeed;
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 5000;
    return boundNumber(Math.round(raw), 500, 60000);
  });
  const direction = $derived(content.direction === 'right' ? 'reverse' : 'normal');
  const repeat = $derived.by(() => {
    if (!autoplay || items.length === 0) return 1;
    let maxSlides = desktopSlides;
    if (tabletSlides > maxSlides) maxSlides = tabletSlides;
    if (mobileSlides > maxSlides) maxSlides = mobileSlides;
    const copies = Math.ceil(maxSlides / items.length);
    return copies < 1 ? 1 : copies;
  });

  interface RenderedSlide {
    item: Slide;
    key: string;
    duplicate: boolean;
    hidden: boolean;
  }

  const renderedSlides = $derived.by((): RenderedSlide[] => {
    if (items.length === 0) return [];
    const base: RenderedSlide[] = [];
    const copies = autoplay ? repeat : 1;
    for (let copy = 0; copy < copies; copy += 1) {
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        if (!item) continue;
        base.push({
          item,
          key: `base-${copy}-${index}`,
          duplicate: copy > 0,
          hidden: copy > 0,
        });
      }
    }
    if (!autoplay) return base;
    return [
      ...base,
      ...base.map((slide, index) => ({
        item: slide.item,
        key: `clone-${index}`,
        duplicate: true,
        hidden: true,
      })),
    ];
  });

  const baseSlideCount = $derived(items.length * repeat);
  const duration = $derived.by(() => {
    const total = autoplaySpeed * (baseSlideCount < 1 ? 1 : baseSlideCount);
    return total < 1000 ? 1000 : total;
  });
  const carouselStyle = $derived(
    [
      `--sb-carousel-cols: ${desktopSlides}`,
      `--sb-carousel-cols-tablet: ${tabletSlides}`,
      `--sb-carousel-cols-mobile: ${mobileSlides}`,
      `--sb-carousel-gap: ${gap}`,
      `--sb-carousel-duration: ${duration}ms`,
      `--sb-carousel-direction: ${direction}`,
    ].join('; '),
  );
  const carouselClass = $derived(
    [
      'sb-carousel',
      autoplay ? 'sb-carousel--autoplay' : 'sb-carousel--manual',
      autoplay && pauseOnHover ? 'sb-carousel--pause-on-hover' : '',
      id ? `sb-${id}` : '',
      advancedClasses(advanced),
    ]
      .filter((part) => part.length > 0)
      .join(' '),
  );
</script>

{#snippet slideContent(item: Slide)}
  {#if item.imageUrl && item.imageAlt && item.imageWidth && item.imageHeight}
    <img
      src={item.imageUrl}
      alt={item.imageAlt}
      width={item.imageWidth}
      height={item.imageHeight}
      loading="lazy"
      decoding="async"
      class="sb-carousel-img"
    />
  {/if}
  {#if item.title}
    <h3 class="sb-carousel-slide-title sb-type-h3">{item.title}</h3>
  {/if}
  {#if item.text}
    <p class="sb-carousel-slide-text sb-type-body">{item.text}</p>
  {/if}
{/snippet}

<section {id} class={carouselClass} style={carouselStyle}>
  <div class="sb-carousel-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-carousel-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-carousel-subtitle sb-type-body">{content.subtitle}</p>
    {/if}
    {#if items.length > 0}
      <div class="sb-carousel-viewport">
        <!-- A scrollable region must be keyboard-focusable so keyboard users can
             pan it with arrow keys (WCAG 2.1.1). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div
          class="sb-carousel-track"
          role="region"
          aria-label={content.title || t('blocks.carousel.region')}
          tabindex="0"
        >
          {#each renderedSlides as slide (slide.key)}
            <article
              class={`sb-carousel-slide${slide.duplicate ? ' sb-carousel-slide--clone' : ''}`}
              aria-hidden={slide.hidden ? 'true' : undefined}
            >
              {@render slideContent(slide.item)}
            </article>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</section>

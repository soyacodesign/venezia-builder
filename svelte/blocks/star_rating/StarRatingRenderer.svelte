<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: {
      rating?: number;
      align?: 'left' | 'center' | 'right';
      caption?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const stars = [1, 2, 3, 4, 5];
  const rating = $derived.by(() => {
    const raw =
      typeof content.rating === 'number' && Number.isFinite(content.rating)
        ? Math.round(content.rating)
        : 0;
    if (raw < 0) return 0;
    if (raw > 5) return 5;
    return raw;
  });
  const align = $derived(content.align ?? 'center');
</script>

<section
  {id}
  class={`sb-star_rating sb-star_rating--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-star_rating-container">
    <div class="sb-star_rating-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {#each stars as star (star)}
        <span class={`sb-star_rating-star ${star <= rating ? 'is-active' : ''}`} aria-hidden="true"
          >★</span
        >
      {/each}
    </div>
    {#if content.caption}
      <p class="sb-star_rating-caption sb-type-body">{content.caption}</p>
    {/if}
  </div>
</section>

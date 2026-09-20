<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface TestimonialItem {
    id?: string;
    quote: string;
    author: string;
    role?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: TestimonialItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section
  id={id}
  class={`sb-testimonials ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-testimonials-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-testimonials-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-testimonials-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-testimonials-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-testimonials-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-testimonials-title">{content.title}</h5>
      {:else}
        <h6 class="sb-testimonials-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-testimonials-subtitle">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-testimonials-grid">
        {#each content.items as item (item.id ?? item.author)}
          <figure class="sb-testimonials-card">
            <blockquote class="sb-testimonials-quote">
              <p>"{item.quote}"</p>
            </blockquote>
            <figcaption class="sb-testimonials-caption">
              <cite class="sb-testimonials-author">{item.author}</cite>
              {#if item.role}
                <span class="sb-testimonials-role">{item.role}</span>
              {/if}
            </figcaption>
          </figure>
        {/each}
      </div>
    {/if}
  </div>
</section>

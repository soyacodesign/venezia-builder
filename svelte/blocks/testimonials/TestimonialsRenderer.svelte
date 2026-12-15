<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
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

<section {id} class={`sb-testimonials ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-testimonials-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-testimonials-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-testimonials-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-testimonials-grid">
        {#each content.items as item (item.id ?? item.author)}
          <figure class="sb-testimonials-card">
            <blockquote class="sb-testimonials-quote sb-type-body">
              <p>"{item.quote}"</p>
            </blockquote>
            <figcaption class="sb-testimonials-caption">
              <cite class="sb-testimonials-author sb-type-body">{item.author}</cite>
              {#if item.role}
                <span class="sb-testimonials-role sb-type-body">{item.role}</span>
              {/if}
            </figcaption>
          </figure>
        {/each}
      </div>
    {/if}
  </div>
</section>

<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import type { RichTextDocument } from '../../../core/types/richtext';
  import RichText from '../../components/RichText.svelte';
  import { resolveHeadingLevel } from '../headingLevel';

  interface FaqItem {
    id?: string;
    question: string;
    answer: RichTextDocument | string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: FaqItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section
  id={id}
  class={`sb-faq ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-faq-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-faq-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-faq-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-faq-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-faq-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-faq-title">{content.title}</h5>
      {:else}
        <h6 class="sb-faq-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-faq-subtitle">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-faq-list">
        {#each content.items as item (item.id ?? item.question)}
          <details class="sb-faq-item">
            <summary class="sb-faq-summary">
              <span>{item.question}</span>
            </summary>
            <div class="sb-faq-answer">
              <RichText content={item.answer} />
            </div>
          </details>
        {/each}
      </div>
    {/if}
  </div>
</section>

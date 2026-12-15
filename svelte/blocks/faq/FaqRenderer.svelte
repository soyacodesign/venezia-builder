<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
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

<section {id} class={`sb-faq ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-faq-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-faq-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-faq-subtitle sb-type-body">{content.subtitle}</p>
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

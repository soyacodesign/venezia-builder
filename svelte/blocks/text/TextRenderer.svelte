<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: { text?: string; align?: 'left' | 'center' | 'right' };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const align = $derived(content.align ?? 'left');
</script>

<section
  {id}
  class={`sb-text sb-text--${align} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-text-container">
    {#if content.text}
      <p class="sb-text-content sb-type-body">{content.text}</p>
    {/if}
  </div>
</section>

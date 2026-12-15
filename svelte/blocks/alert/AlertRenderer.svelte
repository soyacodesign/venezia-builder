<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: {
      type?: 'info' | 'success' | 'warning' | 'error';
      title?: string;
      text?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const type = $derived(
    content.type === 'success' || content.type === 'warning' || content.type === 'error'
      ? content.type
      : 'info',
  );
</script>

<section {id} class={`sb-alert ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-alert-container">
    <aside class={`sb-alert-box sb-alert-box--${type}`} role="note">
      {#if content.title}
        <p class="sb-alert-title sb-type-h5">{content.title}</p>
      {/if}
      {#if content.text}
        <p class="sb-alert-text sb-type-body">{content.text}</p>
      {/if}
    </aside>
  </div>
</section>

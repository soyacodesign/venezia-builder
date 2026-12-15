<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: {
      title?: string;
      value?: number;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const value = $derived.by(() => {
    const raw =
      typeof content.value === 'number' && Number.isFinite(content.value) ? content.value : 0;
    if (raw < 0) return 0;
    if (raw > 100) return 100;
    return raw;
  });
</script>

<section {id} class={`sb-progress ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-progress-container">
    {#if content.title}
      <p class="sb-progress-title sb-type-h5">{content.title}</p>
    {/if}
    <div class="sb-progress-header">
      <progress class="sb-progress-bar" {value} max="100" aria-label={content.title || 'Progress'}>
        {value}%
      </progress>
      <span class="sb-progress-value sb-type-body">{value}%</span>
    </div>
  </div>
</section>

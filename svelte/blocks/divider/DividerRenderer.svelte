<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: { style?: 'solid' | 'dashed' | 'dotted' };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const dividerStyle = $derived(content.style ?? 'solid');
</script>

<section {id} class={`sb-divider ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}>
  <div class="sb-divider-container">
    <hr class={`sb-divider-line sb-divider-line--${dividerStyle}`} />
  </div>
</section>

<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface Props {
    id?: string;
    content: { size?: 'sm' | 'md' | 'lg' };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const size = $derived(content.size ?? 'md');
</script>

<div
  {id}
  class={`sb-spacer sb-spacer--${size} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
  aria-hidden="true"
></div>

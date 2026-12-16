<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { Block, StyleProps, AdvancedProps } from '../../../core/types';
  import { blockRenderers } from '../registry';
  import { resolveContainerDirection } from '../../../core/blocks/container/layout';

  interface Props {
    id?: string;
    content: Record<string, unknown>;
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
    children?: Block[];
  }

  let { id, content, styles: _styles, advanced, children = [] }: Props = $props();
  const direction = $derived(resolveContainerDirection(content));
</script>

<section
  {id}
  class={`sb-container sb-container--${direction} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-container-inner">
    {#each children as child (child.id)}
      {@const Renderer = blockRenderers[child.type]}
      {#if Renderer}
        <Renderer
          id={child.id}
          content={child.content}
          styles={child.styles}
          advanced={child.advanced}
          children={child.children}
        />
      {/if}
    {/each}
  </div>
</section>

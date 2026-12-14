<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { blockRenderers } from '../blocks/registry';

  interface Props {
    blocks: Block[];
  }

  let { blocks }: Props = $props();
</script>

<div class="template-block-flow">
  {#each blocks as block (block.id)}
    {@const Renderer = blockRenderers[block.type]}
    {#if Renderer}
      <div class={`template-block template-block-${block.type}`}>
        <Renderer
          id={block.id}
          content={block.content}
          styles={block.styles}
          advanced={block.advanced}
          children={block.children}
        />
      </div>
    {/if}
  {/each}
</div>

<style>
  .template-block-flow {
    display: flex;
    flex-direction: column;
    gap: var(--sb-section-gap, 2rem);
  }

  .template-block {
    position: relative;
  }
</style>

<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { blockRenderers } from '../blocks/registry';

  interface Props {
    blocks: Block[];
  }

  let { blocks }: Props = $props();
</script>

{#each blocks as block (block.id)}
  {@const Renderer = blockRenderers[block.type]}
  {#if Renderer}
    {#if block.advanced?.anchorId}
      <div id={block.advanced.anchorId}>
        <Renderer
          id={block.id}
          content={block.content}
          styles={block.styles}
          advanced={block.advanced}
          children={block.children}
        />
      </div>
    {:else}
      <Renderer
        id={block.id}
        content={block.content}
        styles={block.styles}
        advanced={block.advanced}
        children={block.children}
      />
    {/if}
  {/if}
{/each}

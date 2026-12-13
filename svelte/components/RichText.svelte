<!-- eslint-disable svelte/no-navigation-without-resolve -->
<script lang="ts">
  import type {
    RichTextDocument,
    RichTextInlineNode,
    RichTextLink,
  } from '../../core/types/richtext';

  interface Props {
    content?: RichTextDocument | string;
    class?: string;
  }

  const { content = [], class: className = '' }: Props = $props();

  function isLink(node: RichTextInlineNode): node is RichTextLink {
    return 'type' in node && node.type === 'link';
  }
</script>

{#snippet renderInlines(children: RichTextInlineNode[])}
  {#each children as child, cIdx (cIdx)}
    {#if isLink(child)}
      <!-- href es una URL de contenido estático o externo, no una ruta de SvelteKit -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={child.href} rel="noopener noreferrer">
        {#each child.children as span, sIdx (sIdx)}
          {#if span.bold && span.italic}
            <strong><em>{span.text}</em></strong>
          {:else if span.bold}
            <strong>{span.text}</strong>
          {:else if span.italic}
            <em>{span.text}</em>
          {:else}
            {span.text}
          {/if}
        {/each}
      </a>
    {:else if child.bold && child.italic}
      <strong><em>{child.text}</em></strong>
    {:else if child.bold}
      <strong>{child.text}</strong>
    {:else if child.italic}
      <em>{child.text}</em>
    {:else}
      {child.text}
    {/if}
  {/each}
{/snippet}

{#if typeof content === 'string'}
  <div class="sb-richtext {className}">
    <p>{content}</p>
  </div>
{:else if Array.isArray(content)}
  <div class="sb-richtext {className}">
    {#each content as block, bIdx (bIdx)}
      {#if block.type === 'paragraph'}
        <p>
          {@render renderInlines(block.children)}
        </p>
      {:else if block.type === 'heading'}
        {#if block.level === 2}
          <h2>{@render renderInlines(block.children)}</h2>
        {:else if block.level === 3}
          <h3>{@render renderInlines(block.children)}</h3>
        {:else if block.level === 4}
          <h4>{@render renderInlines(block.children)}</h4>
        {:else if block.level === 5}
          <h5>{@render renderInlines(block.children)}</h5>
        {:else if block.level === 6}
          <h6>{@render renderInlines(block.children)}</h6>
        {/if}
      {:else if block.type === 'list'}
        {#if block.ordered}
          <ol>
            {#each block.items as item, iIdx (iIdx)}
              <li>{@render renderInlines(item.children)}</li>
            {/each}
          </ol>
        {:else}
          <ul>
            {#each block.items as item, iIdx (iIdx)}
              <li>{@render renderInlines(item.children)}</li>
            {/each}
          </ul>
        {/if}
      {/if}
    {/each}
  </div>
{/if}

<style>
  :global(.sb-richtext) {
    line-height: 1.6;
  }
  :global(.sb-richtext p) {
    margin: 0 0 1rem 0;
  }
  :global(.sb-richtext p:last-child) {
    margin-bottom: 0;
  }
  :global(.sb-richtext h2),
  :global(.sb-richtext h3),
  :global(.sb-richtext h4),
  :global(.sb-richtext h5),
  :global(.sb-richtext h6) {
    margin: 1.5rem 0 0.5rem 0;
  }
  :global(.sb-richtext ul),
  :global(.sb-richtext ol) {
    margin: 0 0 1rem 1.5rem;
    padding: 0;
  }
  :global(.sb-richtext a) {
    color: inherit;
    text-decoration: underline;
  }
</style>

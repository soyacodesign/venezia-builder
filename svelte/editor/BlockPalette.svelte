<script lang="ts">
  interface Props {
    onadd: (type: string) => void;
  }

  const { onadd }: Props = $props();

  const availableBlocks = [
    {
      type: 'hero',
      title: 'Hero Block',
      description: 'Header banner with headline, subtitle, and CTA button',
    },
  ];
</script>

<aside class="block-palette" aria-label="Block Palette">
  <h3 class="block-palette__title">Blocks</h3>
  <div class="block-palette__list">
    {#each availableBlocks as block (block.type)}
      <div class="block-palette__item">
        <div class="block-palette__info">
          <span class="block-palette__item-title">{block.title}</span>
          <span class="block-palette__item-desc">{block.description}</span>
        </div>
        <button
          type="button"
          class="block-palette__btn-add"
          onclick={() => onadd(block.type)}
          aria-label={`Add ${block.title}`}
        >
          + Add
        </button>
      </div>
    {/each}
  </div>
</aside>

<style>
  .block-palette {
    width: 260px;
    background: #ffffff;
    border-right: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    padding: 1rem;
    gap: 1rem;
    overflow-y: auto;
  }

  .block-palette__title {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #64748b;
    margin: 0;
  }

  .block-palette__list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .block-palette__item {
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: #f8fafc;
  }

  .block-palette__info {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .block-palette__item-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: #1e293b;
  }

  .block-palette__item-desc {
    font-size: 0.75rem;
    color: #64748b;
    line-height: 1.25;
  }

  .block-palette__btn-add {
    min-height: 44px;
    background: #3b82f6;
    color: #ffffff;
    border: none;
    border-radius: 0.25rem;
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .block-palette__btn-add:hover {
    background: #2563eb;
  }
</style>

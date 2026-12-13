<script lang="ts">
  import { getBlockSchema } from '../../core/blocks/registry';
  import { BLOCK_TYPES, type BlockSchema } from '../../core/types/schema';
  import { t } from '../i18n';
  import { translateBlockLabel, translateCategory } from '../i18n/schemaLabels';

  interface Props {
    onadd: (type: string) => void;
  }

  const { onadd }: Props = $props();

  const availableBlocks = BLOCK_TYPES.map((type) => getBlockSchema(type)).filter(
    (block): block is BlockSchema => block !== undefined,
  );
</script>

<aside class="block-palette" aria-label={t('blockPalette.title')}>
  <h3 class="block-palette__title">{t('blockPalette.title')}</h3>
  <div class="block-palette__list">
    {#each availableBlocks as block (block.type)}
      <div class="block-palette__item">
        <div class="block-palette__info">
          <span class="block-palette__item-title">{translateBlockLabel(block.label)}</span>
          <span class="block-palette__item-desc">
            {t('blockPalette.meta', {
              category: translateCategory(block.category),
              count: block.properties.length,
            })}
          </span>
        </div>
        <button
          type="button"
          class="block-palette__btn-add"
          onclick={() => onadd(block.type)}
          aria-label={t('blockPalette.addBlock', {
            name: translateBlockLabel(block.label),
          })}
        >
          {t('blockPalette.add')}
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
    background: #2563eb;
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
    background: #1d4ed8;
  }

  @media (max-width: 1024px) {
    .block-palette {
      width: 100%;
      max-height: none;
      border-right: none;
      border-bottom: 1px solid #e2e8f0;
      overflow-x: auto;
      overflow-y: visible;
    }

    .block-palette__list {
      flex-direction: row;
      align-items: stretch;
    }

    .block-palette__item {
      min-width: 180px;
      flex: 0 0 180px;
    }
  }
</style>

<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface ToggleItem {
    id?: string;
    title?: string;
    content?: string;
  }

  interface Props {
    id?: string;
    content: {
      openFirst?: boolean;
      items?: ToggleItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const items = $derived(content.items ?? []);
  const openFirst = $derived(content.openFirst === true);
</script>

<section {id} class={`sb-toggle ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  {#if items.length > 0}
    <div class="sb-toggle-container">
      {#each items as item, index (item.id ?? index)}
        <details class="sb-toggle-item" open={openFirst && index === 0}>
          <summary class="sb-toggle-summary">{item.title}</summary>
          {#if item.content}
            <div class="sb-toggle-content">
              <p class="sb-type-body">{item.content}</p>
            </div>
          {/if}
        </details>
      {/each}
    </div>
  {/if}
</section>

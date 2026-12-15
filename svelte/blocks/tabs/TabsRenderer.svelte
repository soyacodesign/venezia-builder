<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';

  interface TabItem {
    id?: string;
    title?: string;
    content?: string;
  }

  interface Props {
    id?: string;
    content: {
      items?: TabItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const items = $derived(content.items ?? []);
  const group = $derived(id ?? 'tabs');
</script>

<section {id} class={`sb-tabs ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  {#if items.length > 0}
    <div class="sb-tabs-container">
      {#each items as item, index (item.id ?? index)}
        <input
          class="sb-tabs-input"
          type="radio"
          name={`sb-tabs-${group}`}
          id={`sb-tabs-${group}-${index}`}
          checked={index === 0}
        />
        <label class="sb-tabs-label" for={`sb-tabs-${group}-${index}`}>{item.title}</label>
        <div class="sb-tabs-panel">
          {#if item.content}
            <p class="sb-tabs-text sb-type-body">{item.content}</p>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>

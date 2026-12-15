<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface ScheduleItem {
    id?: string;
    label: string;
    time: string;
    instructor?: string;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: ScheduleItem[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-schedules ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-schedules-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-schedules-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-schedules-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-schedules-table-wrap">
        <table class="sb-schedules-table sb-type-body">
          <caption class="sb-schedules-caption">Class Schedule & Timings</caption>
          <thead>
            <tr>
              <th scope="col" class="sb-schedules-th">Class</th>
              <th scope="col" class="sb-schedules-th">Time</th>
              <th scope="col" class="sb-schedules-th">Coach</th>
            </tr>
          </thead>
          <tbody>
            {#each content.items as item (item.id ?? `${item.label}-${item.time}`)}
              <tr class="sb-schedules-row">
                <td class="sb-schedules-td"><strong>{item.label}</strong></td>
                <td class="sb-schedules-td">{item.time}</td>
                <td class="sb-schedules-td">{item.instructor ?? '-'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>

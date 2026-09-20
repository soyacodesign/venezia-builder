<script lang="ts">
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

<section
  id={id}
  class={`sb-schedules ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}
>
  <div class="sb-schedules-container">
    {#if content.title}
      {#if level === 1}
        <h1 class="sb-schedules-title">{content.title}</h1>
      {:else if level === 2}
        <h2 class="sb-schedules-title">{content.title}</h2>
      {:else if level === 3}
        <h3 class="sb-schedules-title">{content.title}</h3>
      {:else if level === 4}
        <h4 class="sb-schedules-title">{content.title}</h4>
      {:else if level === 5}
        <h5 class="sb-schedules-title">{content.title}</h5>
      {:else}
        <h6 class="sb-schedules-title">{content.title}</h6>
      {/if}
    {/if}
    {#if content.subtitle}
      <p class="sb-schedules-subtitle">{content.subtitle}</p>
    {/if}

    {#if content.items && content.items.length > 0}
      <div class="sb-schedules-table-wrap">
        <table class="sb-schedules-table">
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

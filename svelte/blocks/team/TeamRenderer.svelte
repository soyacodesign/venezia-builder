<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface TeamMember {
    id?: string;
    name?: string;
    role?: string;
    imageUrl?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      items?: TeamMember[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const items = $derived(content.items ?? []);
</script>

<section {id} class={`sb-team ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-team-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-team-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-team-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    {#if items.length > 0}
      <div class="sb-team-grid">
        {#each items as member (member.id ?? member.name)}
          <article class="sb-team-card">
            {#if member.imageUrl && member.imageAlt && member.imageWidth && member.imageHeight}
              <img
                src={member.imageUrl}
                alt={member.imageAlt}
                width={member.imageWidth}
                height={member.imageHeight}
                loading="lazy"
                decoding="async"
                class="sb-team-img"
              />
            {/if}
            {#if member.name}
              <h3 class="sb-team-name sb-type-h3">{member.name}</h3>
            {/if}
            {#if member.role}
              <p class="sb-team-role sb-type-body">{member.role}</p>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  </div>
</section>

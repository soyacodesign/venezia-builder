<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      audioUrl?: string;
      captionsUrl?: string;
      caption?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
</script>

<section {id} class={`sb-audio ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-audio-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-audio-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.audioUrl}
      <figure class="sb-audio-figure">
        <audio class="sb-audio-player" controls preload="metadata" src={content.audioUrl}>
          <track kind="captions" src={content.captionsUrl} srclang="en" label="English" />
        </audio>
        {#if content.caption}
          <figcaption class="sb-audio-caption sb-type-body">{content.caption}</figcaption>
        {/if}
      </figure>
    {/if}
  </div>
</section>

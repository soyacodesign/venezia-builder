<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      source?: 'file' | 'youtube-nocookie' | 'vimeo';
      videoId?: string;
      videoUrl?: string;
      posterUrl?: string;
      captionsUrl?: string;
      caption?: string;
      aspectRatio?: '16:9' | '4:3';
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const ratioClass = $derived(content.aspectRatio === '4:3' ? 'sb-video--4-3' : 'sb-video--16-9');
  const useEmbed = $derived(content.source === 'youtube-nocookie' || content.source === 'vimeo');
  const embedSrc = $derived.by(() => {
    if (!content.videoId || !/^[A-Za-z0-9_-]{6,64}$/.test(content.videoId)) return null;
    if (content.source === 'youtube-nocookie') {
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(content.videoId)}?rel=0`;
    }
    if (content.source === 'vimeo') {
      return `https://player.vimeo.com/video/${encodeURIComponent(content.videoId)}?dnt=1`;
    }
    return null;
  });
</script>

<section
  {id}
  class={`sb-video ${ratioClass} ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}
>
  <div class="sb-video-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-video-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if useEmbed}
      {#if embedSrc}
        <figure class="sb-video-figure">
          <iframe
            class="sb-video-player"
            src={embedSrc}
            title={content.title || 'Video'}
            loading="lazy"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
          {#if content.caption}
            <figcaption class="sb-video-caption sb-type-body">{content.caption}</figcaption>
          {/if}
        </figure>
      {/if}
    {:else if content.videoUrl}
      <figure class="sb-video-figure">
        <video
          class="sb-video-player"
          controls
          preload="metadata"
          playsinline
          poster={content.posterUrl || undefined}
          src={content.videoUrl}
        >
          <track kind="captions" src={content.captionsUrl} srclang="en" label="English" />
        </video>
        {#if content.caption}
          <figcaption class="sb-video-caption sb-type-body">{content.caption}</figcaption>
        {/if}
      </figure>
    {/if}
  </div>
</section>

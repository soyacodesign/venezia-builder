<script lang="ts">
  import EditorApp from '../../../../../svelte/editor/EditorApp.svelte';
  import { LocalPageRepository } from '../../../../../adapters/localPageRepository';
  import { LocalMediaAdapter } from '../../../../../svelte/media/localMediaAdapter';
  import { editorStore } from '../../../../../svelte/stores/editorStore.svelte';

  const repository = new LocalPageRepository({ prefix: 'venezia_builder_demo_pages' });
  const mediaAdapter = new LocalMediaAdapter({ key: 'venezia_builder_demo_pages_media' });

  const initialPageId =
    typeof window !== 'undefined'
      ? (new URLSearchParams(window.location.search).get('page') ?? undefined)
      : undefined;

  let hasResolvedPage = false;

  $effect(() => {
    if (typeof window === 'undefined') return;
    const currentPageId = editorStore.currentPageId;
    const pageCount = editorStore.pages.length;
    if (currentPageId !== null || pageCount > 0) {
      hasResolvedPage = true;
    }
    if (!hasResolvedPage) return;

    const url = new URL(window.location.href);
    if (currentPageId !== null) {
      if (url.searchParams.get('page') === currentPageId) return;
      url.searchParams.set('page', currentPageId);
    } else {
      if (!url.searchParams.has('page')) return;
      url.searchParams.delete('page');
    }
    window.history.replaceState(window.history.state, '', url);
  });
</script>

<svelte:head>
  <title>Venezia Builder Multi-Page Demo</title>
</svelte:head>

<EditorApp {repository} store={editorStore} {mediaAdapter} pageId={initialPageId} />

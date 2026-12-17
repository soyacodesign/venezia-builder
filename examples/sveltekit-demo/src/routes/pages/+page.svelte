<script lang="ts">
  import EditorApp from '../../../../../svelte/editor/EditorApp.svelte';
  import { LocalPageRepository } from '../../../../../adapters/localPageRepository';
  import { LocalMediaAdapter } from '../../../../../svelte/media/localMediaAdapter';
  import { editorStore } from '../../../../../svelte/stores/editorStore.svelte';

  const repository = new LocalPageRepository({ prefix: 'venezia_builder_demo_pages' });
  const mediaAdapter = new LocalMediaAdapter({ key: 'venezia_builder_demo_pages_media' });
</script>

<svelte:head>
  <title>Venezia Builder Multi-Page Demo</title>
</svelte:head>

<EditorApp {repository} store={editorStore} {mediaAdapter} />

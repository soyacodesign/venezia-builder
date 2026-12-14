<script lang="ts">
  import { onMount } from 'svelte';
  import EditorApp from '../../../../svelte/editor/EditorApp.svelte';
  import { LocalStorageAdapter } from '../../../../adapters/localStorageAdapter';
  import { LocalMediaAdapter } from '../../../../svelte/media/localMediaAdapter';
  import { editorStore } from '../../../../svelte/stores/editorStore.svelte';

  const adapter = new LocalStorageAdapter({ key: 'venezia_builder_demo_page' });
  const mediaAdapter = new LocalMediaAdapter({ key: 'venezia_builder_demo_media' });

  onMount(() => {
    editorStore.load(adapter);
  });
</script>

<svelte:head>
  <title>Venezia Builder Demo</title>
</svelte:head>

<EditorApp {adapter} store={editorStore} {mediaAdapter} />

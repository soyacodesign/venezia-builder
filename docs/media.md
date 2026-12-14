# Media library

Venezia includes a lightweight media picker for image fields. It is an
integration point, not a hosted upload service.

## Usage

```svelte
<script lang="ts">
  import { EditorApp, EditorStore, LocalMediaAdapter } from 'venezia-builder';

  const store = new EditorStore();
  const mediaAdapter = new LocalMediaAdapter({ key: 'my_media' });
</script>

<EditorApp {store} {mediaAdapter} />
```

Image fields show **Choose from library**. The picker can:

- add an image by HTTPS URL, alt text, width and height;
- list existing assets;
- remove assets;
- upload files **only if the adapter implements `upload()`**.

## Adapter contract

```ts
interface MediaAdapter {
  list(): Promise<MediaAsset[]>;
  add?(asset: Omit<MediaAsset, 'id'>): Promise<MediaAsset>;
  upload?(file: File): Promise<MediaAsset>;
  remove?(id: string): Promise<void>;
}

interface MediaAsset {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  mime?: string;
}
```

`LocalMediaAdapter` stores metadata in `localStorage` and only accepts HTTPS
URLs. It does **not** upload files.

For real uploads and WebP/AVIF conversion, implement `upload()` with your
storage backend (S3, Supabase Storage, Cloudflare Images, etc.) and return the
final HTTPS URL plus dimensions.

## Security and performance

- Published image sources must be `https://`; `data:`, `blob:` and `file:` are
  rejected by validation.
- The picker stores alt text and dimensions, so published `<img>` keeps
  `alt`, `width` and `height`.
- Renderers add `loading="lazy"` and `decoding="async"`.
- Uploading and converting images is the adapter's responsibility; the core
  stays free of server SDKs.

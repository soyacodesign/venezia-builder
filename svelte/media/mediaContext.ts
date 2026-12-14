// svelte/media/mediaContext.ts
import { getContext, setContext } from 'svelte';
import type { MediaAsset } from './types';

export interface MediaPickerContext {
  openPicker: (onSelect: (asset: MediaAsset) => void) => void;
}

const MEDIA_CONTEXT_KEY = Symbol('venezia-media-picker');

export function setMediaPicker(context: MediaPickerContext): void {
  setContext(MEDIA_CONTEXT_KEY, context);
}

export function getMediaPicker(): MediaPickerContext | undefined {
  return getContext<MediaPickerContext | undefined>(MEDIA_CONTEXT_KEY);
}

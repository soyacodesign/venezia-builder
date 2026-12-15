export const BLOCK_DRAG_TYPE = 'application/x-venezia-block';

export function isBlockDrag(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes(BLOCK_DRAG_TYPE) ?? false;
}

export function readDraggedBlockType(event: DragEvent): string | null {
  const custom = event.dataTransfer?.getData(BLOCK_DRAG_TYPE);
  if (custom) return custom;
  return event.dataTransfer?.getData('text/plain') || null;
}

export function dropSide(event: DragEvent, element: HTMLElement): 'before' | 'after' {
  const rect = element.getBoundingClientRect();
  return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
}

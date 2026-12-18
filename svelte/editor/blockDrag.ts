export const BLOCK_DRAG_TYPE = 'application/x-venezia-block';

let activeBlockType: string | null = null;

export function beginBlockDrag(type: string): void {
  activeBlockType = type;
}

export function endBlockDrag(): void {
  activeBlockType = null;
}

export function isBlockDrag(event: DragEvent): boolean {
  return activeBlockType !== null || (event.dataTransfer?.types.includes(BLOCK_DRAG_TYPE) ?? false);
}

export function readDraggedBlockType(event: DragEvent): string | null {
  const custom = event.dataTransfer?.getData(BLOCK_DRAG_TYPE);
  if (custom) return custom;
  if (activeBlockType) return activeBlockType;
  return event.dataTransfer?.getData('text/plain') || null;
}

export function dropSide(event: DragEvent, element: HTMLElement): 'before' | 'after' {
  const rect = element.getBoundingClientRect();
  return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
}

let activeClose: (() => void) | null = null;

export function registerOpenContextMenu(close: () => void): void {
  if (activeClose && activeClose !== close) activeClose();
  activeClose = close;
}

export function unregisterOpenContextMenu(close: () => void): void {
  if (activeClose === close) activeClose = null;
}

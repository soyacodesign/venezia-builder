// svelte/blocks/cssRegistry.ts
//
// Static CSS supplied by registered block extensions. Kept in a lightweight
// module so the editor store and the publish helpers can read it without
// importing the Svelte renderer components.
const registeredBlockCss = new Map<string, string>();

export function registerBlockCss(type: string, css: string | undefined): () => void {
  if (css === undefined) return () => {};
  registeredBlockCss.set(type, css);
  return () => {
    if (registeredBlockCss.get(type) === css) {
      registeredBlockCss.delete(type);
    }
  };
}

export function getRegisteredBlockCss(type: string): string | undefined {
  return registeredBlockCss.get(type);
}

export function getExtensionBlockCss(types: Iterable<string>): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const type of types) {
    if (seen.has(type)) continue;
    seen.add(type);
    const css = registeredBlockCss.get(type);
    if (css && css.trim().length > 0) {
      parts.push(css.trim());
    }
  }
  return parts.join('\n\n');
}

/**
 * Validador y fallback para niveles de encabezado HTML (h1 - h6).
 */
export function resolveHeadingLevel(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6) {
    return value;
  }
  return fallback;
}

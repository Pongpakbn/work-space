// Each project has an accent colour for its tile, one of the six categorical chart tokens, so it follows the brand and the
// light or dark mode. The project can choose its slot (manifest `accent`, 1 to 6); without one it is derived from the id,
// never stored, so it cannot drift. Classes are written out in full so Tailwind can see them.
const ACCENTS = [
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-1)_16%,transparent)] text-(--wds-color-chart-categorical-1)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-2)_16%,transparent)] text-(--wds-color-chart-categorical-2)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-3)_16%,transparent)] text-(--wds-color-chart-categorical-3)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-4)_16%,transparent)] text-(--wds-color-chart-categorical-4)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-5)_16%,transparent)] text-(--wds-color-chart-categorical-5)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-6)_16%,transparent)] text-(--wds-color-chart-categorical-6)',
] as const;

/** 0 to 5. The project's own slot (1 to 6) wins; otherwise a stable hash of the id. */
export function accentIndex(id: string, accent?: number | null): number {
  if (typeof accent === 'number' && Number.isInteger(accent) && accent >= 1 && accent <= ACCENTS.length) return accent - 1;
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % ACCENTS.length;
}

export const accentClass = (id: string, accent?: number | null) => ACCENTS[accentIndex(id, accent)]!;

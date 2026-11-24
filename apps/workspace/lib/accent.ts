// Each project gets a stable accent colour for its tile, taken from the six categorical chart tokens (so it follows the
// brand and the light or dark mode). It is derived from the project id, never stored, so it cannot drift.
// Classes are written out in full so Tailwind can see them.
const ACCENTS = [
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-1)_16%,transparent)] text-(--wds-color-chart-categorical-1)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-2)_16%,transparent)] text-(--wds-color-chart-categorical-2)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-3)_16%,transparent)] text-(--wds-color-chart-categorical-3)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-4)_16%,transparent)] text-(--wds-color-chart-categorical-4)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-5)_16%,transparent)] text-(--wds-color-chart-categorical-5)',
  'bg-[color-mix(in_srgb,var(--wds-color-chart-categorical-6)_16%,transparent)] text-(--wds-color-chart-categorical-6)',
] as const;

/** 0 to 5, the same for the same id on every build. */
export function accentIndex(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % ACCENTS.length;
}

export const accentClass = (id: string) => ACCENTS[accentIndex(id)]!;

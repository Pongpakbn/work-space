// Theme (brand + mode) is handled by @pongpakbn/themes. The Workspace is a design-system tool: it starts on the default
// (coloured) brand, follows the visitor's light or dark preference, and lets them switch brand to see the project accents
// and every component in each brand.
import { brands, type Brand } from '@pongpakbn/tokens';

export const THEME_OPTIONS = { defaultBrand: 'default' as Brand, brands };

/** Names shown in the brand switcher. */
export const BRAND_LABELS: Record<string, string> = { default: 'Default', 'brand-a': 'Brand A', 'brand-b': 'Brand B', mono: 'Mono' };

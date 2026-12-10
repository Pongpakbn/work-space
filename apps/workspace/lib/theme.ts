// Theme (brand + mode) is handled by @pongpakbn/themes. The Workspace is a design-system tool: it starts on the mono (Refined Mono)
// brand, follows the visitor's light or dark preference, and lets them switch between the two brands (mono, default)
// to see every component in each.
import { brands, type Brand } from '@pongpakbn/tokens';

export const THEME_OPTIONS = { defaultBrand: 'mono' as Brand, brands };

/** Names shown in the brand switcher. */
export const BRAND_LABELS: Record<string, string> = { default: 'Default', mono: 'Mono' };

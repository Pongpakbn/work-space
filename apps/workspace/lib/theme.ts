// Theme (brand + mode) is handled by @pongpakbn/themes. The Workspace is a design-system tool: it uses the single ReUI
// brand (Light & Dark) and follows the visitor's light or dark preference.
import { brands, type Brand } from '@pongpakbn/tokens';

export const THEME_OPTIONS = { defaultBrand: 'default' as Brand, brands };

/** Names shown in the brand switcher (hidden while there is only one brand). */
export const BRAND_LABELS: Record<string, string> = { default: 'ReUI' };

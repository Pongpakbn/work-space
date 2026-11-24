// Theme (brand + mode) is handled by @pongpakbn/themes. The Workspace is a design-system tool, so it uses the
// mono brand and follows the visitor's light or dark preference.
import { brands, type Brand } from '@pongpakbn/tokens';

export const THEME_OPTIONS = { defaultBrand: 'mono' as Brand, brands };

// Theme (brand + mode) is handled by @pongpakbn/themes. This file only keeps the app's own settings.
import { brands, type Brand } from '@pongpakbn/tokens';

export type Lang = 'th' | 'en';

export const LANG_COOKIE = 'wds-lang';
export const parseLang = (v?: string): Lang => (v === 'en' ? 'en' : 'th');

/** Options shared by the server reader (layout.tsx). A real product would set fixedBrand: true. */
export const THEME_OPTIONS = { defaultBrand: 'default' as Brand, brands };

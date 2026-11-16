// Server-safe theme helpers (no React, no DOM). Used by the server render, the inline script and
// the client provider, so all three agree on cookie names and fallbacks.

export type ModePreference = 'light' | 'dark' | 'system';
export type ResolvedMode = 'light' | 'dark';
/** Spacing/control-size overlay: `data-density`. */
export type Density = 'comfortable' | 'compact';
/** `standard`, `more` (data-contrast="more"), or `system` = follow prefers-contrast: more. */
export type ContrastPreference = 'standard' | 'more' | 'system';
export type ResolvedContrast = 'standard' | 'more';

export interface CookieNames {
  brand: string;
  mode: string;
  density: string;
  contrast: string;
}

export const DEFAULT_COOKIES: CookieNames = { brand: 'wds-brand', mode: 'wds-theme', density: 'wds-density', contrast: 'wds-contrast' };

export interface ReadThemeOptions<B extends string> {
  defaultBrand: B;
  /** Allowed brands. Unknown cookie values fall back to defaultBrand. */
  brands?: readonly B[];
  /** Fixed brand per app (the common case): ignores the brand cookie. */
  fixedBrand?: boolean;
  defaultMode?: ModePreference;
  defaultDensity?: Density;
  defaultContrast?: ContrastPreference;
  cookies?: Partial<CookieNames>;
}

export interface ThemeState<B extends string> {
  brand: B;
  /** The user's preference. */
  mode: ModePreference;
  /** What the server should render as data-theme. "system" renders light; themeScript corrects it before paint. */
  ssrMode: ResolvedMode;
  density: Density;
  /** The user's preference. */
  contrast: ContrastPreference;
  /** What the server should render as data-contrast. "system" renders standard; themeScript corrects it before paint. */
  ssrContrast: ResolvedContrast;
}

/**
 * Read the theme from cookies on the server.
 *   Next.js:  const jar = await cookies(); readTheme((n) => jar.get(n)?.value, { defaultBrand: 'mono' })
 */
export function readTheme<B extends string>(get: (name: string) => string | undefined, opts: ReadThemeOptions<B>): ThemeState<B> {
  const names = { ...DEFAULT_COOKIES, ...opts.cookies };
  const rawBrand = opts.fixedBrand ? undefined : get(names.brand);
  const brand = rawBrand && (!opts.brands || (opts.brands as readonly string[]).includes(rawBrand)) ? (rawBrand as B) : opts.defaultBrand;
  const rawMode = get(names.mode);
  const mode: ModePreference = rawMode === 'light' || rawMode === 'dark' || rawMode === 'system' ? rawMode : (opts.defaultMode ?? 'system');
  const rawDensity = get(names.density);
  const density: Density = rawDensity === 'compact' || rawDensity === 'comfortable' ? rawDensity : (opts.defaultDensity ?? 'comfortable');
  const rawContrast = get(names.contrast);
  const contrast: ContrastPreference = rawContrast === 'standard' || rawContrast === 'more' || rawContrast === 'system' ? rawContrast : (opts.defaultContrast ?? 'system');
  return { brand, mode, ssrMode: mode === 'system' ? 'light' : mode, density, contrast, ssrContrast: contrast === 'more' ? 'more' : 'standard' };
}

/** Parse a raw Cookie header (for frameworks without a cookie API). */
export function cookieGetter(header: string | null | undefined) {
  const map = new Map((header ?? '').split(/;\s*/).filter(Boolean).map((kv) => {
    const i = kv.indexOf('=');
    return [decodeURIComponent(kv.slice(0, i)), decodeURIComponent(kv.slice(i + 1))] as const;
  }));
  return (name: string) => map.get(name);
}

/**
 * Blocking inline script for <head> (docs/architecture/04 §4.5). Runs before first paint and only
 * resolves "system" (or a missing cookie) using prefers-color-scheme. Never throws (storage may be blocked).
 */
export function themeScript({ cookies, defaultMode = 'system', defaultContrast = 'system' }: { cookies?: Partial<CookieNames>; defaultMode?: ModePreference; defaultContrast?: ContrastPreference } = {}) {
  const names = { ...DEFAULT_COOKIES, ...cookies };
  const name = JSON.stringify(names.mode);
  const cname = JSON.stringify(names.contrast);
  const fallback = JSON.stringify(defaultMode);
  const cfallback = JSON.stringify(defaultContrast);
  // Also resolves contrast ("system" -> prefers-contrast: more) so high-contrast users never see a standard-contrast flash.
  return `(function(){try{var d=document.documentElement,g=function(n){return (document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]+)'))||[])[1]},m=g(${name})||${fallback};if(m!=='light'&&m!=='dark'){m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.setAttribute('data-theme',m);var c=g(${cname})||${cfallback};if(c!=='more'&&c!=='standard'){c=window.matchMedia('(prefers-contrast: more)').matches?'more':'standard'}d.setAttribute('data-contrast',c)}catch(e){}})();`;
}

export function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

// Server-safe theme helpers (no React, no DOM). Used by the server render, the inline script and
// the client provider, so all three agree on cookie names and fallbacks.

export type ModePreference = 'light' | 'dark' | 'system';
export type ResolvedMode = 'light' | 'dark';

export interface CookieNames {
  brand: string;
  mode: string;
}

export const DEFAULT_COOKIES: CookieNames = { brand: 'wds-brand', mode: 'wds-theme' };

export interface ReadThemeOptions<B extends string> {
  defaultBrand: B;
  /** Allowed brands. Unknown cookie values fall back to defaultBrand. */
  brands?: readonly B[];
  /** Fixed brand per app (the common case): ignores the brand cookie. */
  fixedBrand?: boolean;
  defaultMode?: ModePreference;
  cookies?: Partial<CookieNames>;
}

export interface ThemeState<B extends string> {
  brand: B;
  /** The user's preference. */
  mode: ModePreference;
  /** What the server should render as data-theme. "system" renders light; themeScript corrects it before paint. */
  ssrMode: ResolvedMode;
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
  return { brand, mode, ssrMode: mode === 'system' ? 'light' : mode };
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
export function themeScript({ cookies, defaultMode = 'system' }: { cookies?: Partial<CookieNames>; defaultMode?: ModePreference } = {}) {
  const name = JSON.stringify({ ...DEFAULT_COOKIES, ...cookies }.mode);
  const fallback = JSON.stringify(defaultMode);
  return `(function(){try{var d=document.documentElement,n=${name},m=(document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]+)'))||[])[1]||${fallback};if(m!=='light'&&m!=='dark'){m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.setAttribute('data-theme',m)}catch(e){}})();`;
}

export function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

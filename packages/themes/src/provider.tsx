'use client';
// Runtime theming: one provider per app, nested scopes anywhere.
// State lives on <html data-brand data-theme> (instant, no React re-render needed for CSS) and in
// cookies (so the next server render matches; no flash).
import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { DEFAULT_COOKIES, writeCookie, type CookieNames, type ModePreference, type ResolvedMode } from './config.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystem(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
const systemSnapshot = () => window.matchMedia(DARK_QUERY).matches;
const serverSnapshot = () => false;

export interface ThemeContextValue {
  brand: string;
  setBrand: (brand: string) => void;
  /** User preference: light | dark | system. */
  mode: ModePreference;
  setMode: (mode: ModePreference) => void;
  /** What is painted right now. */
  resolvedMode: ResolvedMode;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
/** Nearest theme scope (provider root or a nested ThemeScope). */
const ScopeContext = createContext<{ brand: string; mode: ResolvedMode } | null>(null);

export interface ThemeProviderProps {
  /** Usually fixed per app and rendered by the server (see readTheme). */
  brand: string;
  /** Initial preference, normally from readTheme on the server. Default "system". */
  mode?: ModePreference;
  cookies?: Partial<CookieNames>;
  children: ReactNode;
}

export function ThemeProvider({ brand: initialBrand, mode: initialMode = 'system', cookies, children }: ThemeProviderProps) {
  const names = { ...DEFAULT_COOKIES, ...cookies };
  const [brand, setBrandState] = useState(initialBrand);
  const [mode, setModeState] = useState<ModePreference>(initialMode);
  const systemDark = useSyncExternalStore(subscribeSystem, systemSnapshot, serverSnapshot);
  const resolvedMode: ResolvedMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    document.documentElement.dataset.brand = brand;
  }, [brand]);
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
    document.documentElement.style.colorScheme = resolvedMode;
  }, [resolvedMode]);

  const setBrand = useCallback((b: string) => { setBrandState(b); writeCookie(names.brand, b); }, [names.brand]);
  const setMode = useCallback((m: ModePreference) => { setModeState(m); writeCookie(names.mode, m); }, [names.mode]);

  const value = useMemo(() => ({ brand, setBrand, mode, setMode, resolvedMode }), [brand, setBrand, mode, setMode, resolvedMode]);
  const scope = useMemo(() => ({ brand, mode: resolvedMode }), [brand, resolvedMode]);
  return (
    <ThemeContext value={value}>
      <ScopeContext value={scope}>{children}</ScopeContext>
    </ThemeContext>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error('useTheme() must be used inside <ThemeProvider>.');
  return ctx;
}

export interface ThemeScopeProps extends ComponentProps<'div'> {
  /** Defaults to the enclosing scope's brand. */
  brand?: string;
  /** Defaults to the enclosing scope's resolved mode. */
  mode?: ResolvedMode;
}

/**
 * A nested theme region (an inverse hero, a dark sidebar in a light app).
 * Always writes BOTH data-brand and data-theme: the token CSS selects on the pair
 * (docs/architecture/04 §4.2), so a half-set scope would silently show the wrong theme.
 */
export function ThemeScope({ brand, mode, children, ...props }: ThemeScopeProps) {
  const parent = use(ScopeContext);
  const b = brand ?? parent?.brand;
  const m = mode ?? parent?.mode;
  if (!b || !m) throw new Error('<ThemeScope> needs brand and mode, or an enclosing <ThemeProvider>/<ThemeScope> to inherit from.');
  return (
    <div data-brand={b} data-theme={m} {...props}>
      <ScopeContext value={{ brand: b, mode: m }}>{children}</ScopeContext>
    </div>
  );
}

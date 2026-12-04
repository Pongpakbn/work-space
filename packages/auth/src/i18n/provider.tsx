'use client';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AUTH_LANGUAGE_COOKIE, parseLang } from '../core/cookies.js';
import type { AuthLang } from '../core/types.js';
import { translate } from './messages.js';

export interface AuthI18nValue {
  lang: AuthLang;
  setLang(lang: AuthLang): void;
  t(key: string, vars?: Record<string, string | number>): string;
}

const AuthI18nContext = createContext<AuthI18nValue | null>(null);

export interface AuthI18nProviderProps {
  lang?: AuthLang;
  children: ReactNode;
  /** Persist the choice in a cookie so the next server render matches. */
  persist?: boolean;
}

export function AuthI18nProvider({ lang: initial = 'th', children, persist = true }: AuthI18nProviderProps) {
  const [lang, setLangState] = useState<AuthLang>(parseLang(initial));

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: AuthLang) => {
    setLangState(next);
    if (persist && typeof document !== 'undefined') {
      document.cookie = `${AUTH_LANGUAGE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    }
  }, [persist]);

  const value = useMemo<AuthI18nValue>(() => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }), [lang, setLang]);
  return <AuthI18nContext value={value}>{children}</AuthI18nContext>;
}

export function useAuthI18n(): AuthI18nValue {
  const context = use(AuthI18nContext);
  if (context) return context;
  return { lang: 'th', setLang: () => {}, t: (key, vars) => translate('th', key, vars) };
}

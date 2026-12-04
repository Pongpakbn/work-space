'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_LANGUAGE_COOKIE, parseLang } from '../core/cookies.js';
import { translate } from './messages.js';
const AuthI18nContext = createContext(null);
export function AuthI18nProvider({ lang: initial = 'th', children, persist = true }) {
    const [lang, setLangState] = useState(parseLang(initial));
    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);
    const setLang = useCallback((next) => {
        setLangState(next);
        if (persist && typeof document !== 'undefined') {
            document.cookie = `${AUTH_LANGUAGE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        }
    }, [persist]);
    const value = useMemo(() => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }), [lang, setLang]);
    return _jsx(AuthI18nContext, { value: value, children: children });
}
export function useAuthI18n() {
    const context = use(AuthI18nContext);
    if (context)
        return context;
    return { lang: 'th', setLang: () => { }, t: (key, vars) => translate('th', key, vars) };
}
//# sourceMappingURL=provider.js.map
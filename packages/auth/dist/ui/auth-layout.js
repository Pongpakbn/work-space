'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// One layout for every auth screen: a narrow card, the Workspace mark, a language switch and a theme
// toggle. Built only from @pongpakbn/ui components and token utilities.
import { useEffect, useState } from 'react';
import { Container, Inline, SegmentedControl, IconButton } from '@pongpakbn/ui';
import { MoonIcon, SunIcon } from '@pongpakbn/icons';
import { AuthI18nProvider, useAuthI18n } from '../i18n/provider.js';
function WorkspaceMark() {
    return (_jsxs("span", { className: "inline-flex items-center gap-inline-sm", children: [_jsx("span", { "aria-hidden": "true", className: "inline-flex size-control-sm items-center justify-center rounded-control-sm bg-action-primary-default text-label-md text-action-primary-foreground", children: "W" }), _jsx("span", { className: "text-heading-sm text-text-primary", lang: "en", translate: "no", children: "Workspace" })] }));
}
function ThemeToggle() {
    const { t } = useAuthI18n();
    const [dark, setDark] = useState(false);
    useEffect(() => {
        setDark(document.documentElement.dataset.theme === 'dark');
    }, []);
    const toggle = () => {
        const next = dark ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        document.documentElement.style.colorScheme = next;
        document.cookie = `wds-theme=${next}; path=/; max-age=31536000; samesite=lax`;
        setDark(!dark);
    };
    return (_jsx(IconButton, { size: "sm", variant: "ghost", label: t('auth.common.theme.dark'), pressed: dark, icon: dark ? _jsx(SunIcon, { size: "sm" }) : _jsx(MoonIcon, { size: "sm" }), onClick: toggle }));
}
function LanguageSwitch() {
    const { lang, setLang, t } = useAuthI18n();
    return (_jsx(SegmentedControl, { size: "sm", variant: "subtle", "aria-label": t('auth.common.language.label'), value: lang, onValueChange: (value) => setLang(value), options: [
            { value: 'th', label: _jsx("span", { lang: "th", children: "\u0E44\u0E17\u0E22" }) },
            { value: 'en', label: _jsx("span", { lang: "en", children: "English" }) },
        ] }));
}
function AuthFrame({ children, title, showLanguage, width }) {
    const { t } = useAuthI18n();
    useEffect(() => {
        if (title)
            document.title = t('auth.common.pageTitle', { screen: title });
    }, [title, t]);
    return (_jsxs("div", { className: "flex min-h-svh flex-col bg-background-canvas text-text-primary", children: [_jsx("header", { className: "border-b border-border-subtle py-inset-sm", children: _jsx(Container, { width: "content", children: _jsxs(Inline, { justify: "between", gap: "sm", children: [_jsx(WorkspaceMark, {}), _jsxs(Inline, { gap: "sm", justify: "end", children: [showLanguage && _jsx(LanguageSwitch, {}), _jsx(ThemeToggle, {})] })] }) }) }), _jsx("main", { id: "main", className: width === 'page' ? 'flex flex-1 flex-col px-layout-gutter py-layout-section' : 'flex flex-1 flex-col px-layout-gutter pb-layout-section pt-layout-section md:items-center md:justify-center md:py-layout-section', children: _jsx("div", { className: width === 'page' ? 'w-full max-w-(--wds-size-container-prose) md:mx-auto' : 'w-full max-w-(--wds-size-dialog-sm) md:mx-auto', children: children }) })] }));
}
export function AuthLayout({ children, lang = 'th', title, showLanguage = true, width = 'card' }) {
    return (_jsx(AuthI18nProvider, { lang: lang, children: _jsx(AuthFrame, { title: title, showLanguage: showLanguage, width: width, children: children }) }));
}
//# sourceMappingURL=auth-layout.js.map
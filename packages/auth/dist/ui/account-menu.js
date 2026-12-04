'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Alert, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@pongpakbn/ui';
import { ChevronDownIcon, ExternalLinkIcon, LogOutIcon, UserIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { signOut } from '../browser/token.js';
export function AccountMenu({ user, accountHref, logoutUrl = '/auth/logout', compact = false }) {
    const { t } = useAuthI18n();
    const [failed, setFailed] = useState(false);
    const name = user.displayName ?? user.username ?? user.email ?? '';
    return (_jsxs("div", { className: "flex flex-col items-end gap-stack-xs", children: [_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { asChild: true, children: _jsx(Button, { variant: "ghost", size: "sm", iconStart: _jsx(UserIcon, { size: "sm" }), iconEnd: compact ? undefined : _jsx(ChevronDownIcon, { size: "sm" }), "aria-label": compact ? t('auth.accountMenu.label', { name }) : undefined, children: compact ? '' : name }) }), _jsxs(DropdownMenuContent, { align: "end", children: [_jsxs(DropdownMenuLabel, { children: [_jsx("span", { className: "block text-text-primary", children: name }), user.email && _jsx("span", { className: "block text-caption text-text-secondary", lang: "en", dir: "ltr", children: user.email })] }), _jsx(DropdownMenuSeparator, {}), accountHref && (_jsx(DropdownMenuItem, { icon: _jsx(ExternalLinkIcon, { size: "sm" }), asChild: true, children: _jsx("a", { href: accountHref, children: t('auth.accountMenu.account') }) })), _jsx(DropdownMenuItem, { icon: _jsx(LogOutIcon, { size: "sm" }), onSelect: () => { setFailed(false); signOut({ logoutUrl }).then((ok) => { if (!ok)
                                    setFailed(true); }); }, children: _jsxs("span", { className: "flex flex-col", children: [_jsx("span", { children: t('auth.accountMenu.signOut') }), _jsx("span", { className: "text-caption text-text-secondary", children: t('auth.accountMenu.signOutHint') })] }) })] })] }), failed && _jsx(Alert, { tone: "danger", title: t('auth.error.network.title'), role: "alert", children: t('auth.error.network.body') })] }));
}
//# sourceMappingURL=account-menu.js.map
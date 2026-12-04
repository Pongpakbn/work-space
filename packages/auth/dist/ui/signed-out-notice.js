'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert, Button, Stack } from '@pongpakbn/ui';
import { LogOutIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
export function SignedOutNotice({ returnProject, accessTokenMinutes, signInHref = '/login', resetHref = '/forgot-password' }) {
    const { t } = useAuthI18n();
    return (_jsxs(AuthCard, { title: t('auth.signedOut.title'), icon: _jsx(LogOutIcon, { size: "lg" }), focusTitle: true, children: [_jsx("p", { className: "m-0 text-body-md text-text-secondary", children: t('auth.signedOut.body') }), _jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: typeof accessTokenMinutes === 'number' ? t('auth.signedOut.delay', { minutes: accessTokenMinutes }) : t('auth.signedOut.delayUnknown') }), _jsxs(Stack, { gap: "sm", children: [_jsx(Button, { variant: "primary", size: "lg", fullWidth: true, asChild: true, children: _jsx("a", { href: signInHref, children: t('auth.common.signInAgain') }) }), returnProject && (_jsx(Button, { variant: "secondary", size: "lg", fullWidth: true, asChild: true, children: _jsx("a", { href: returnProject.origin, children: t('auth.signedOut.backTo', { project: returnProject.name }) }) }))] }), _jsx(Alert, { tone: "info", title: t('auth.signedOut.hint'), action: _jsx(Button, { variant: "link", asChild: true, children: _jsx("a", { href: resetHref, children: t('auth.signedOut.resetLink') }) }) })] }));
}
//# sourceMappingURL=signed-out-notice.js.map
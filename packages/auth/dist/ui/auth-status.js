'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Alert } from '@pongpakbn/ui';
import { AuthCard } from './auth-card.js';
import { useAuthI18n } from '../i18n/provider.js';
export function AuthStatus({ title, body, icon, tone = 'neutral', actions, hint, referenceCode, focusTitle = true, children }) {
    const { t } = useAuthI18n();
    return (_jsxs(AuthCard, { title: title, icon: icon, iconTone: tone, focusTitle: focusTitle, children: [_jsx("p", { className: "m-0 text-body-md text-text-secondary", children: body }), hint && _jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: hint }), children, actions && _jsx("div", { className: "flex flex-col gap-stack-sm", children: actions }), referenceCode && (_jsxs("p", { className: "m-0 text-caption text-text-muted", children: [t('auth.common.referenceCode'), ": ", _jsx("code", { className: "select-all", lang: "en", children: referenceCode })] }))] }));
}
export function AuthInlineAlert({ tone, title, children }) {
    return (_jsx(Alert, { tone: tone, title: title, role: tone === 'info' || tone === 'success' ? 'status' : 'alert', children: children }));
}
//# sourceMappingURL=auth-status.js.map
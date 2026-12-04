'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { Alert } from '@pongpakbn/ui';
import { useAuthI18n } from '../i18n/provider.js';
/** Shown only when two or more fields are invalid; focus moves here on submit. */
export function ErrorSummary({ items, ref }) {
    const { t } = useAuthI18n();
    if (items.length < 2)
        return null;
    return (_jsx(Alert, { ref: ref, tabIndex: -1, tone: "danger", title: t('auth.common.errorSummary.title', { count: items.length }), children: _jsx("ul", { className: "m-0 flex list-disc flex-col gap-stack-xs ps-inset-md", children: items.map((item) => (_jsx("li", { children: _jsx("a", { href: `#${item.id}`, className: "underline underline-offset-2", onClick: (event) => {
                        event.preventDefault();
                        const field = document.getElementById(item.id);
                        field?.focus();
                        field?.scrollIntoView({ block: 'center' });
                    }, children: item.label }) }, item.id))) }) }));
}
//# sourceMappingURL=error-summary.js.map
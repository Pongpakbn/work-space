'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
import { Card, Stack } from '@pongpakbn/ui';
const iconTone = {
    neutral: 'text-text-secondary',
    danger: 'text-feedback-danger-icon',
    success: 'text-feedback-success-icon',
    warning: 'text-feedback-warning-icon',
};
export function AuthCard({ title, description, icon, iconTone: tone = 'neutral', children, footer, focusTitle = false, before, titleId }) {
    const heading = useRef(null);
    useEffect(() => {
        if (focusTitle)
            heading.current?.focus();
    }, [focusTitle]);
    return (_jsx(Card, { variant: "outlined", padding: "none", children: _jsx("div", { className: "p-inset-md sm:p-inset-lg", children: _jsxs(Stack, { gap: "lg", children: [icon && (_jsx("span", { "aria-hidden": "true", className: `inline-flex size-control-lg items-center justify-center self-start rounded-pill bg-background-subtle ${iconTone[tone]}`, children: icon })), _jsxs(Stack, { gap: "xs", children: [_jsx("h1", { ref: heading, id: titleId, tabIndex: -1, className: "m-0 text-heading-md text-text-primary outline-none", children: title }), description && _jsx("p", { className: "m-0 text-body-md text-text-secondary", children: description })] }), before, children, footer] }) }) }));
}
//# sourceMappingURL=auth-card.js.map
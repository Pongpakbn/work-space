'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Inline, Stack } from '@pongpakbn/ui';
import { useAuthI18n } from '../i18n/provider.js';
/** "Continue to <project>" plus the registered host. Never renders anything from the URL. */
export function ProjectContext({ project, mark }) {
    const { t } = useAuthI18n();
    return (_jsxs(Inline, { gap: "sm", align: "center", className: "rounded-container-sm border border-border-subtle p-inset-sm", children: [mark && _jsx("span", { "aria-hidden": "true", className: "inline-flex shrink-0", children: mark }), _jsxs(Stack, { gap: "xs", className: "min-w-0", children: [_jsxs("p", { className: "m-0 text-label-md text-text-primary", children: [t('auth.common.context.continueTo', { project: '' }), _jsx("span", { lang: "en", translate: "no", children: project.name })] }), _jsx("p", { className: "m-0 text-caption text-text-secondary", lang: "en", dir: "ltr", style: { overflowWrap: 'anywhere' }, children: project.host })] })] }));
}
//# sourceMappingURL=project-context.js.map
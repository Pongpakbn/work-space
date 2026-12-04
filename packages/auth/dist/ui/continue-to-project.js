'use client';
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Button, LoadingState } from '@pongpakbn/ui';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ProjectContext } from './project-context.js';
export function ContinueToProject({ project, callbackUrl, mark }) {
    const { t } = useAuthI18n();
    const [showManual, setShowManual] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setShowManual(true), 5000);
        return () => clearTimeout(timer);
    }, []);
    return (_jsxs(AuthCard, { title: t('auth.handoff.title', { project: project.name }), focusTitle: true, before: _jsx(ProjectContext, { project: project, mark: mark }), children: [_jsx(LoadingState, { label: t('auth.handoff.status', { project: project.name }), delayMs: 0 }), showManual && (_jsxs(_Fragment, { children: [_jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: t('auth.handoff.manual') }), _jsx(Button, { variant: "secondary", size: "lg", fullWidth: true, asChild: true, children: _jsx("a", { href: callbackUrl, children: t('auth.handoff.continue') }) })] }))] }));
}
//# sourceMappingURL=continue-to-project.js.map
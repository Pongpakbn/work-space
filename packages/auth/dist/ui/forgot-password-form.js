'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Field, Input } from '@pongpakbn/ui';
import { ArrowLeftIcon, MailIcon } from '@pongpakbn/icons';
import { validateEmail } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ProjectContext } from './project-context.js';
import { focusField } from './action-types.js';
export function ForgotPasswordForm({ project, mark, action, unavailable, backHref = '/login', signInHref = '/login' }) {
    const { t } = useAuthI18n();
    const [email, setEmail] = useState('');
    const [error, setError] = useState();
    const [formError, setFormError] = useState(unavailable ? 'auth.error.unavailable' : undefined);
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [resent, setResent] = useState(false);
    const inputRef = useRef(null);
    useEffect(() => {
        if (cooldown <= 0)
            return;
        const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);
    const send = async (event) => {
        event?.preventDefault();
        if (submitting)
            return;
        const validation = validateEmail(email);
        if (validation) {
            setError(t(validation));
            focusField('forgot-email');
            return;
        }
        if (unavailable) {
            setFormError('auth.error.unavailable');
            return;
        }
        setSubmitting(true);
        setFormError(undefined);
        const result = await action({ email: email.trim().toLowerCase() });
        setSubmitting(false);
        if (result.ok) {
            setSent(true);
            setCooldown(60);
            setResent(false);
        }
        else if (result.error) {
            setFormError(result.error);
        }
    };
    const resend = async () => {
        if (cooldown > 0 || submitting)
            return;
        setSubmitting(true);
        const result = await action({ email: email.trim().toLowerCase() });
        setSubmitting(false);
        if (result.ok) {
            setCooldown(60);
            setResent(true);
        }
    };
    if (sent) {
        return (_jsxs(AuthCard, { title: t('auth.common.checkEmail.title'), icon: _jsx(MailIcon, { size: "lg" }), focusTitle: true, children: [_jsx("p", { className: "m-0 text-body-md text-text-primary", lang: "en", dir: "ltr", style: { overflowWrap: 'anywhere' }, children: email }), _jsx("p", { className: "m-0 text-body-md text-text-secondary", children: t('auth.forgot.sent.body', { email }) }), _jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: t('auth.forgot.sent.hint') }), resent && _jsx(Alert, { tone: "success", title: t('auth.forgot.sent.resent'), role: "status" }), _jsx(Button, { variant: "secondary", size: "lg", fullWidth: true, onClick: resend, disabled: cooldown > 0, loading: submitting, loadingLabel: t('auth.forgot.submitting'), children: cooldown > 0 ? t('auth.common.resendCooldown', { seconds: cooldown }) : t('auth.forgot.sent.resend') }), _jsx(Button, { variant: "link", onClick: () => { setSent(false); setCooldown(0); requestAnimationFrame(() => inputRef.current?.focus()); }, children: t('auth.forgot.sent.differentEmail') }), _jsx(Button, { variant: "link", asChild: true, children: _jsx("a", { href: signInHref, children: t('auth.common.backToSignIn') }) })] }));
    }
    return (_jsx(AuthCard, { title: t('auth.forgot.title'), description: t('auth.forgot.description'), before: project ? _jsx(ProjectContext, { project: project, mark: mark }) : null, children: _jsxs("form", { noValidate: true, onSubmit: send, className: "flex flex-col gap-stack-lg", children: [formError && _jsx(Alert, { tone: formError === 'auth.error.unavailable' ? 'warning' : 'danger', title: t(`${formError}.title`), role: "alert", children: t(`${formError}.body`) }), _jsx(Field, { id: "forgot-email", label: t('auth.forgot.email.label'), error: error, required: true, markOptional: true, children: _jsx(Input, { id: "forgot-email", name: "email", type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false, size: "lg", value: email, readOnly: submitting, onChange: (event) => { setEmail(event.target.value); setError(undefined); } }) }), _jsx(Button, { type: "submit", variant: "primary", size: "lg", fullWidth: true, loading: submitting, loadingLabel: t('auth.forgot.submitting'), children: t('auth.forgot.submit') }), _jsx(Button, { variant: "link", asChild: true, iconStart: _jsx(ArrowLeftIcon, { size: "sm" }), children: _jsx("a", { href: backHref, children: t('auth.common.backToSignIn') }) })] }) }));
}
//# sourceMappingURL=forgot-password-form.js.map
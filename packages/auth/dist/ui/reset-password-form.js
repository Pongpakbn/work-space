'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { Alert, Button, LoadingState, Stack } from '@pongpakbn/ui';
import { CheckCircleIcon } from '@pongpakbn/icons';
import { validateConfirmPassword, validateNewPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField } from './action-types.js';
export function ResetPasswordForm({ project, mark, action, unavailable, checking = false, continueHref = '/', onSuccess }) {
    const { t } = useAuthI18n();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState(unavailable ? 'auth.error.unavailable' : undefined);
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const summary = useRef(null);
    const validate = () => ({
        password: validateNewPassword(password),
        confirmPassword: validateConfirmPassword(password, confirmPassword),
    });
    const submit = async (event) => {
        event.preventDefault();
        if (submitting)
            return;
        const errors = validate();
        setFieldErrors(errors);
        const invalid = Object.keys(errors).filter((key) => errors[key]);
        if (invalid.length > 0) {
            if (invalid.length >= 2)
                requestAnimationFrame(() => summary.current?.focus());
            else
                focusField(invalid[0] === 'password' ? 'reset-password' : 'reset-password-confirm');
            return;
        }
        if (unavailable) {
            setFormError('auth.error.unavailable');
            return;
        }
        setSubmitting(true);
        setFormError(undefined);
        const result = await action({ password, confirmPassword });
        if (result.ok) {
            setSubmitting(false);
            setDone(true);
            onSuccess?.();
            return;
        }
        setSubmitting(false);
        if (result.fieldErrors)
            setFieldErrors(result.fieldErrors);
        if (result.error)
            setFormError(result.error);
    };
    if (checking) {
        return (_jsx(AuthCard, { title: t('auth.reset.title'), children: _jsx(LoadingState, { label: t('auth.reset.checking'), delayMs: 300 }) }));
    }
    if (done) {
        return (_jsxs(AuthCard, { title: t('auth.reset.success.title'), icon: _jsx(CheckCircleIcon, { size: "lg" }), iconTone: "success", focusTitle: true, children: [_jsx("p", { className: "m-0 text-body-md text-text-secondary", children: t('auth.reset.success.body') }), _jsx(Button, { variant: "primary", size: "lg", fullWidth: true, asChild: true, children: _jsx("a", { href: continueHref, children: project ? t('auth.reset.success.continue', { project: project.name }) : t('auth.reset.success.continueWorkspace') }) })] }));
    }
    const errors = Object.keys(fieldErrors).filter((key) => fieldErrors[key]);
    const labels = { password: t('auth.reset.password.label'), confirmPassword: t('auth.reset.confirm.label') };
    return (_jsx(AuthCard, { title: t('auth.reset.title'), description: t('auth.reset.description', { min: 8 }), before: project ? _jsx(ProjectContext, { project: project, mark: mark }) : null, children: _jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-col gap-stack-lg", children: [_jsx(ErrorSummary, { ref: summary, items: errors.map((key) => ({ id: key === 'password' ? 'reset-password' : 'reset-password-confirm', label: labels[key] })) }), formError && _jsx(Alert, { tone: formError === 'auth.error.unavailable' ? 'warning' : 'danger', title: t(`${formError}.title`), role: "alert", children: t(`${formError}.body`) }), _jsxs(Stack, { gap: "md", children: [_jsx(PasswordField, { id: "reset-password", name: "password", label: labels.password, autoComplete: "new-password", value: password, readOnly: submitting, error: fieldErrors.password ? t(fieldErrors.password) : undefined, onChange: setPassword }), _jsx(PasswordField, { id: "reset-password-confirm", name: "confirmPassword", label: labels.confirmPassword, autoComplete: "new-password", value: confirmPassword, readOnly: submitting, error: fieldErrors.confirmPassword ? t(fieldErrors.confirmPassword) : undefined, onChange: setConfirmPassword })] }), _jsx(Button, { type: "submit", variant: "primary", size: "lg", fullWidth: true, loading: submitting, loadingLabel: t('auth.reset.submitting'), children: t('auth.reset.submit') })] }) }));
}
//# sourceMappingURL=reset-password-form.js.map
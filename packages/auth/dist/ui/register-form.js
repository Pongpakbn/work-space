'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { Alert, Button, Field, Input, Stack } from '@pongpakbn/ui';
import { MailIcon } from '@pongpakbn/icons';
import { validateConfirmPassword, validateDisplayName, validateEmail, validateNewPassword, validateUsername } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField } from './action-types.js';
const ids = {
    username: 'register-username',
    displayName: 'register-display-name',
    email: 'register-email',
    password: 'register-password',
    confirmPassword: 'register-password-confirm',
};
export function RegisterForm({ project, mark, action, unavailable, signInHref = '/login', onSuccess }) {
    const { t } = useAuthI18n();
    const [values, setValues] = useState({ username: '', displayName: '', email: '', password: '', confirmPassword: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState(unavailable ? 'auth.error.unavailable' : undefined);
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const summary = useRef(null);
    const validate = () => ({
        username: validateUsername(values.username),
        displayName: validateDisplayName(values.displayName),
        email: validateEmail(values.email),
        password: validateNewPassword(values.password),
        confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
    });
    const setValue = (field, value) => {
        setValues((current) => ({ ...current, [field]: value }));
    };
    const blur = (field) => {
        const errors = validate();
        setFieldErrors((current) => ({ ...current, [field]: errors[field] }));
    };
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
                focusField(ids[invalid[0]]);
            return;
        }
        if (unavailable) {
            setFormError('auth.error.unavailable');
            return;
        }
        setSubmitting(true);
        setFormError(undefined);
        const result = await action({
            username: values.username.trim().toLowerCase(),
            displayName: values.displayName.trim(),
            email: values.email.trim().toLowerCase(),
            password: values.password,
            confirmPassword: values.confirmPassword,
        });
        if (result.ok) {
            if (result.status === 'check-email') {
                setSubmitting(false);
                setSent(true);
                return;
            }
            onSuccess?.();
            return;
        }
        setSubmitting(false);
        if (result.fieldErrors)
            setFieldErrors(result.fieldErrors);
        if (result.error)
            setFormError(result.error);
    };
    if (sent) {
        return (_jsxs(AuthCard, { title: t('auth.common.checkEmail.title'), icon: _jsx(MailIcon, { size: "lg" }), focusTitle: true, children: [_jsx("p", { className: "m-0 text-body-md text-text-primary", lang: "en", dir: "ltr", style: { overflowWrap: 'anywhere' }, children: values.email }), _jsx("p", { className: "m-0 text-body-md text-text-secondary", children: t('auth.register.checkEmail.body', { email: values.email }) }), _jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: t('auth.register.checkEmail.existing') }), _jsx("p", { className: "m-0 text-body-sm text-text-secondary", children: t('auth.common.checkEmail.spam') }), _jsx(Button, { variant: "secondary", size: "lg", fullWidth: true, asChild: true, children: _jsx("a", { href: signInHref, children: t('auth.register.checkEmail.signIn') }) })] }));
    }
    const errors = Object.keys(fieldErrors).filter((key) => fieldErrors[key]);
    const labels = {
        username: t('auth.register.username.label'),
        displayName: t('auth.register.displayName.label'),
        email: t('auth.register.email.label'),
        password: t('auth.register.password.label'),
        confirmPassword: t('auth.register.confirm.label'),
    };
    return (_jsx(AuthCard, { title: t('auth.register.title'), description: t('auth.register.description'), before: project ? _jsx(ProjectContext, { project: project, mark: mark }) : null, children: _jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-col gap-stack-lg", children: [_jsx(ErrorSummary, { ref: summary, items: errors.map((key) => ({ id: ids[key], label: labels[key] })) }), formError && (_jsx(Alert, { tone: formError === 'auth.error.unavailable' ? 'warning' : 'danger', title: t(`${formError}.title`), role: "alert", children: t(`${formError}.body`) })), _jsx("p", { className: "m-0 text-caption text-text-secondary", children: t('auth.common.allRequired') }), _jsxs(Stack, { gap: "md", children: [_jsx(Field, { id: ids.username, label: labels.username, hint: t('auth.register.username.hint'), error: fieldErrors.username ? t(fieldErrors.username) : undefined, required: true, markOptional: true, children: _jsx(Input, { id: ids.username, name: "username", type: "text", autoComplete: "username", autoCapitalize: "none", spellCheck: false, size: "lg", value: values.username, readOnly: submitting, onChange: (event) => setValue('username', event.target.value), onBlur: () => blur('username') }) }), _jsx(Field, { id: ids.displayName, label: labels.displayName, hint: t('auth.register.displayName.hint'), error: fieldErrors.displayName ? t(fieldErrors.displayName) : undefined, required: true, markOptional: true, children: _jsx(Input, { id: ids.displayName, name: "displayName", type: "text", autoComplete: "name", size: "lg", value: values.displayName, readOnly: submitting, onChange: (event) => setValue('displayName', event.target.value), onBlur: () => blur('displayName') }) }), _jsx(Field, { id: ids.email, label: labels.email, hint: t('auth.register.email.hint'), error: fieldErrors.email ? t(fieldErrors.email) : undefined, required: true, markOptional: true, children: _jsx(Input, { id: ids.email, name: "email", type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false, size: "lg", value: values.email, readOnly: submitting, onChange: (event) => setValue('email', event.target.value), onBlur: () => blur('email') }) }), _jsx(PasswordField, { id: ids.password, name: "password", label: labels.password, autoComplete: "new-password", hint: t('auth.register.password.hint', { min: 8 }), value: values.password, readOnly: submitting, error: fieldErrors.password ? t(fieldErrors.password) : undefined, onChange: (value) => setValue('password', value), onBlur: () => blur('password') }), _jsx(PasswordField, { id: ids.confirmPassword, name: "confirmPassword", label: labels.confirmPassword, autoComplete: "new-password", value: values.confirmPassword, readOnly: submitting, error: fieldErrors.confirmPassword ? t(fieldErrors.confirmPassword) : undefined, onChange: (value) => setValue('confirmPassword', value), onBlur: () => blur('confirmPassword') })] }), _jsx(Button, { type: "submit", variant: "primary", size: "lg", fullWidth: true, loading: submitting, loadingLabel: t('auth.register.submitting'), children: t('auth.register.submit') }), _jsxs("p", { className: "m-0 text-body-sm text-text-secondary", children: [t('auth.register.haveAccount'), ' ', _jsx(Button, { variant: "link", asChild: true, children: _jsx("a", { href: signInHref, children: t('auth.register.signInLink') }) })] })] }) }));
}
//# sourceMappingURL=register-form.js.map
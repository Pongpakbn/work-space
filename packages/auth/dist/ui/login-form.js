'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { Alert, Button, Field, Input, Inline, Stack } from '@pongpakbn/ui';
import { validateIdentifier, validateRequiredPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { AuthCard } from './auth-card.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { ProjectContext } from './project-context.js';
import { focusField } from './action-types.js';
export function LoginForm({ project, mark, action, unavailable, forgotHref = '/forgot-password', registerHref = '/register', onSuccess }) {
    const { t } = useAuthI18n();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState(unavailable ? 'auth.error.unavailable' : undefined);
    const [referenceCode, setReferenceCode] = useState();
    const [submitting, setSubmitting] = useState(false);
    const summary = useRef(null);
    const validate = () => ({
        identifier: validateIdentifier(identifier),
        password: validateRequiredPassword(password),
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
                focusField(invalid[0] === 'identifier' ? 'signin-identifier' : 'signin-password');
            return;
        }
        if (unavailable) {
            setFormError('auth.error.unavailable');
            return;
        }
        setSubmitting(true);
        setFormError(undefined);
        setReferenceCode(undefined);
        const result = await action({ identifier: identifier.trim(), password });
        if (result.ok) {
            onSuccess?.();
            return;
        }
        setSubmitting(false);
        if (result.fieldErrors)
            setFieldErrors(result.fieldErrors);
        if (result.referenceCode)
            setReferenceCode(result.referenceCode);
        if (result.error) {
            setFormError(result.error);
            if (result.error === 'auth.error.signIn.invalid') {
                setPassword('');
                requestAnimationFrame(() => focusField('signin-password'));
            }
        }
    };
    const errors = Object.keys(fieldErrors).filter((key) => fieldErrors[key]);
    return (_jsx(AuthCard, { title: t('auth.signIn.title'), description: t('auth.signIn.description'), before: project ? _jsx(ProjectContext, { project: project, mark: mark }) : null, children: _jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-col gap-stack-lg", children: [_jsx(ErrorSummary, { ref: summary, items: errors.map((key) => ({
                        id: key === 'identifier' ? 'signin-identifier' : 'signin-password',
                        label: key === 'identifier' ? t('auth.signIn.identifier.label') : t('auth.signIn.password.label'),
                    })) }), formError && (_jsxs(Alert, { tone: formError === 'auth.error.unavailable' ? 'warning' : formError === 'auth.error.rateLimited' ? 'warning' : 'danger', title: t(`${formError}.title`), role: "alert", children: [t(`${formError}.body`), referenceCode && _jsxs("span", { className: "ms-inline-sm", children: ["(", referenceCode, ")"] })] })), _jsx(Field, { id: "signin-identifier", label: t('auth.signIn.identifier.label'), hint: t('auth.signIn.identifier.hint'), error: fieldErrors.identifier ? t(fieldErrors.identifier) : undefined, required: true, markOptional: true, children: _jsx(Input, { id: "signin-identifier", name: "identifier", type: "text", autoComplete: "username", autoCapitalize: "none", spellCheck: false, size: "lg", value: identifier, readOnly: submitting, onChange: (event) => setIdentifier(event.target.value) }) }), _jsxs(Stack, { gap: "sm", children: [_jsx(PasswordField, { id: "signin-password", name: "password", label: t('auth.signIn.password.label'), autoComplete: "current-password", value: password, readOnly: submitting, error: fieldErrors.password ? t(fieldErrors.password) : undefined, onChange: setPassword }), _jsx(Inline, { justify: "end", children: _jsx(Button, { variant: "link", asChild: true, children: _jsx("a", { href: forgotHref, children: t('auth.signIn.forgot') }) }) })] }), _jsx(Button, { type: "submit", variant: "primary", size: "lg", fullWidth: true, loading: submitting, loadingLabel: t('auth.signIn.submitting'), children: t('auth.signIn.submit') }), _jsxs("p", { className: "m-0 text-body-sm text-text-secondary", children: [t('auth.signIn.noAccount'), ' ', _jsx(Button, { variant: "link", asChild: true, children: _jsx("a", { href: registerHref, children: t('auth.signIn.registerLink') }) })] })] }) }));
}
//# sourceMappingURL=login-form.js.map
'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The hub account page: profile, password, projects and global sign-out. A narrow settings page, not an
// AuthCard. Server work comes in as actions so Storybook and tests pass stubs.
import { useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Field, Input, List, ListItem, Stack } from '@pongpakbn/ui';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { validateConfirmPassword, validateDisplayName, validateNewPassword, validateRequiredPassword } from '../core/validation.js';
import { useAuthI18n } from '../i18n/provider.js';
import { ErrorSummary } from './error-summary.js';
import { PasswordField } from './password-field.js';
import { SignOutButton } from './sign-out-button.js';
import { focusField } from './action-types.js';
function Section({ title, titleId, children }) {
    return (_jsx("section", { "aria-labelledby": titleId, children: _jsx(Card, { variant: "outlined", padding: "none", children: _jsx("div", { className: "p-inset-md sm:p-inset-lg", children: _jsxs(Stack, { gap: "lg", children: [_jsx("h2", { id: titleId, className: "m-0 text-heading-sm text-text-primary", children: title }), children] }) }) }) }));
}
function ProfileSection({ user, saveProfile }) {
    const { t } = useAuthI18n();
    const [displayName, setDisplayName] = useState(user.displayName ?? '');
    const [error, setError] = useState();
    const [formError, setFormError] = useState();
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const submit = async (event) => {
        event.preventDefault();
        if (saving)
            return;
        setSaved(false);
        const invalid = validateDisplayName(displayName);
        setError(invalid);
        if (invalid) {
            focusField('account-display-name');
            return;
        }
        setSaving(true);
        setFormError(undefined);
        const result = await saveProfile({ displayName: displayName.trim() });
        setSaving(false);
        if (result.ok) {
            setSaved(true);
            return;
        }
        if (result.fieldErrors?.displayName)
            setError(result.fieldErrors.displayName);
        else
            setFormError(result.error ?? 'auth.error.generic');
    };
    return (_jsx(Section, { title: t('auth.account.profile.title'), titleId: "account-profile", children: _jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-col gap-stack-lg", children: [formError && _jsx(Alert, { tone: "danger", title: t(`${formError}.title`), role: "alert", children: t(`${formError}.body`) }), _jsx(Field, { id: "account-display-name", label: t('auth.account.displayName.label'), error: error ? t(error) : undefined, children: _jsx(Input, { id: "account-display-name", name: "displayName", autoComplete: "name", size: "lg", value: displayName, readOnly: saving, onChange: (e) => { setDisplayName(e.target.value); setSaved(false); } }) }), _jsxs("dl", { className: "m-0 grid gap-stack-md sm:grid-cols-2", children: [user.username && (_jsxs("div", { children: [_jsx("dt", { className: "text-label-md text-text-secondary", children: t('auth.account.username.label') }), _jsx("dd", { className: "m-0 text-body-md text-text-primary", lang: "en", translate: "no", children: user.username }), _jsx("dd", { className: "m-0 text-caption text-text-secondary", children: t('auth.account.username.hint') })] })), user.email && (_jsxs("div", { children: [_jsx("dt", { className: "text-label-md text-text-secondary", children: t('auth.account.email.label') }), _jsx("dd", { className: "m-0 text-body-md text-text-primary", style: { overflowWrap: 'anywhere' }, children: user.email })] }))] }), _jsxs("div", { className: "flex flex-col gap-stack-sm sm:flex-row sm:items-center sm:justify-end", children: [_jsx("p", { role: "status", className: "m-0 text-body-sm text-text-secondary", children: saved ? t('auth.account.saved') : '' }), _jsx(Button, { type: "submit", variant: "primary", loading: saving, loadingLabel: t('auth.account.saving'), children: t('auth.account.save') })] })] }) }));
}
function PasswordSection({ changePassword }) {
    const { t } = useAuthI18n();
    const [values, setValues] = useState({ currentPassword: '', password: '', confirmPassword: '' });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState();
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const summary = useRef(null);
    const ids = { currentPassword: 'account-current-password', password: 'account-new-password', confirmPassword: 'account-confirm-password' };
    const labels = { currentPassword: t('auth.account.password.current'), password: t('auth.account.password.new'), confirmPassword: t('auth.account.password.confirm') };
    const set = (key) => (value) => { setValues((current) => ({ ...current, [key]: value })); setDone(false); };
    const submit = async (event) => {
        event.preventDefault();
        if (submitting)
            return;
        setDone(false);
        const next = {
            currentPassword: validateRequiredPassword(values.currentPassword),
            password: validateNewPassword(values.password) ?? (values.password === values.currentPassword ? 'auth.error.password.same' : undefined),
            confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
        };
        setErrors(next);
        const invalid = Object.keys(next).filter((key) => next[key]);
        if (invalid.length > 0) {
            if (invalid.length >= 2)
                requestAnimationFrame(() => summary.current?.focus());
            else
                focusField(ids[invalid[0]]);
            return;
        }
        setSubmitting(true);
        setFormError(undefined);
        const result = await changePassword(values);
        setSubmitting(false);
        if (result.ok) {
            setValues({ currentPassword: '', password: '', confirmPassword: '' });
            setDone(true);
            return;
        }
        if (result.fieldErrors) {
            setErrors(result.fieldErrors);
            const first = Object.keys(result.fieldErrors).find((key) => result.fieldErrors?.[key]);
            if (first)
                focusField(ids[first]);
        }
        else
            setFormError(result.error ?? 'auth.error.generic');
    };
    const shown = Object.keys(errors).filter((key) => errors[key]);
    return (_jsx(Section, { title: t('auth.account.password.title'), titleId: "account-password", children: _jsxs("form", { noValidate: true, onSubmit: submit, className: "flex flex-col gap-stack-lg", children: [_jsx(ErrorSummary, { ref: summary, items: shown.map((key) => ({ id: ids[key], label: labels[key] })) }), formError && _jsx(Alert, { tone: "danger", title: t(`${formError}.title`), role: "alert", children: t(`${formError}.body`) }), _jsx(Stack, { gap: "md", children: ['currentPassword', 'password', 'confirmPassword'].map((key) => (_jsx(PasswordField, { id: ids[key], name: key, label: labels[key], autoComplete: key === 'currentPassword' ? 'current-password' : 'new-password', value: values[key], readOnly: submitting, error: errors[key] ? t(errors[key]) : undefined, onChange: set(key) }, key))) }), _jsxs("div", { className: "flex flex-col gap-stack-sm sm:flex-row sm:items-center sm:justify-end", children: [_jsx("p", { role: "status", className: "m-0 text-body-sm text-text-secondary", children: done ? t('auth.account.password.done') : '' }), _jsx(Button, { type: "submit", variant: "primary", loading: submitting, loadingLabel: t('auth.account.password.submitting'), children: t('auth.account.password.submit') })] })] }) }));
}
export function AccountPage({ user, projects, saveProfile, changePassword, logoutUrl }) {
    const { t } = useAuthI18n();
    return (_jsxs(Stack, { gap: "lg", children: [_jsx("h1", { className: "m-0 text-heading-lg text-text-primary", children: t('auth.account.title') }), _jsx(ProfileSection, { user: user, saveProfile: saveProfile }), _jsx(PasswordSection, { changePassword: changePassword }), _jsx(Section, { title: t('auth.account.projects.title'), titleId: "account-projects", children: _jsx(List, { divided: true, children: projects.map((project) => (_jsx(ListItem, { href: project.href, leading: project.mark, title: _jsx("span", { lang: "en", translate: "no", children: project.name }), description: _jsx("span", { lang: "en", dir: "ltr", children: project.host }), meta: _jsxs("span", { className: "inline-flex items-center gap-inline-sm", children: [_jsx(Badge, { tone: "neutral", children: t(project.access === 'open' ? 'auth.account.projects.open' : 'auth.account.projects.member') }), _jsx(ExternalLinkIcon, { size: "sm", "aria-hidden": "true" })] }) }, project.id))) }) }), _jsxs(Section, { title: t('auth.account.signIn.title'), titleId: "account-sign-in", children: [_jsx("p", { className: "m-0 text-body-md text-text-secondary", children: t('auth.account.signIn.description') }), _jsx("div", { children: _jsx(SignOutButton, { logoutUrl: logoutUrl }) })] })] }));
}
//# sourceMappingURL=account-page.js.map
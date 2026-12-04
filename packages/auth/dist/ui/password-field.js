'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { Field, IconButton, Input } from '@pongpakbn/ui';
import { EyeIcon, EyeOffIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
export function PasswordField({ id, label, name, autoComplete, value, onChange, onBlur, hint, error, disabled, readOnly }) {
    const { t } = useAuthI18n();
    const [shown, setShown] = useState(false);
    return (_jsx(Field, { id: id, label: label, hint: hint, error: error, required: true, markOptional: true, children: _jsx(Input, { id: id, name: name, type: shown ? 'text' : 'password', autoComplete: autoComplete, autoCapitalize: "none", spellCheck: false, size: "lg", value: value, disabled: disabled, readOnly: readOnly, onChange: (event) => onChange(event.target.value), onBlur: onBlur, suffix: _jsx(IconButton, { size: "sm", variant: "ghost", label: t('auth.common.password.show'), pressed: shown, "aria-controls": id, onClick: () => setShown((current) => !current), icon: shown ? _jsx(EyeOffIcon, { size: "sm" }) : _jsx(EyeIcon, { size: "sm" }) }) }) }));
}
//# sourceMappingURL=password-field.js.map
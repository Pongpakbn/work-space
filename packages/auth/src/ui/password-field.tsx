'use client';
import { useState } from 'react';
import { Field, IconButton, Input } from '@pongpakbn/ui';
import { EyeIcon, EyeOffIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';

export interface PasswordFieldProps {
  id: string;
  label: string;
  name: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  onChange(value: string): void;
  onBlur?(): void;
  hint?: string;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
}

export function PasswordField({ id, label, name, autoComplete, value, onChange, onBlur, hint, error, disabled, readOnly }: PasswordFieldProps) {
  const { t } = useAuthI18n();
  const [shown, setShown] = useState(false);

  return (
    <Field id={id} label={label} hint={hint} error={error} required markOptional>
      <Input
        id={id}
        name={name}
        type={shown ? 'text' : 'password'}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        size="lg"
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        suffix={
          <IconButton
            size="sm"
            variant="ghost"
            label={t('auth.common.password.show')}
            pressed={shown}
            disabled={disabled}
            aria-controls={id}
            onClick={() => setShown((current) => !current)}
            icon={shown ? <EyeOffIcon size="sm" /> : <EyeIcon size="sm" />}
          />
        }
      />
    </Field>
  );
}

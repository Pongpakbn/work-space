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
export declare function PasswordField({ id, label, name, autoComplete, value, onChange, onBlur, hint, error, disabled, readOnly }: PasswordFieldProps): import("react").JSX.Element;
//# sourceMappingURL=password-field.d.ts.map
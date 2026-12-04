import { type AuthFormBaseProps } from './action-types.js';
export interface ResetPasswordFormProps extends AuthFormBaseProps {
    /** The host is still validating the email link. */
    checking?: boolean;
    continueHref?: string;
    onSuccess?(): void;
}
export declare function ResetPasswordForm({ project, mark, action, unavailable, checking, continueHref, onSuccess }: ResetPasswordFormProps): import("react").JSX.Element;
//# sourceMappingURL=reset-password-form.d.ts.map
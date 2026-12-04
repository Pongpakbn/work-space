import { type AuthFormBaseProps } from './action-types.js';
export interface ForgotPasswordFormProps extends AuthFormBaseProps {
    backHref?: string;
    signInHref?: string;
}
export declare function ForgotPasswordForm({ project, mark, action, unavailable, backHref, signInHref }: ForgotPasswordFormProps): import("react").JSX.Element;
//# sourceMappingURL=forgot-password-form.d.ts.map
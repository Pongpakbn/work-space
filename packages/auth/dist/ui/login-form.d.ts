import { type AuthFormBaseProps } from './action-types.js';
export interface LoginFormProps extends AuthFormBaseProps {
    forgotHref?: string;
    registerHref?: string;
    onSuccess?(): void;
}
export declare function LoginForm({ project, mark, action, unavailable, forgotHref, registerHref, onSuccess }: LoginFormProps): import("react").JSX.Element;
//# sourceMappingURL=login-form.d.ts.map
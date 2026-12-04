import { type AuthFormBaseProps } from './action-types.js';
export interface RegisterFormProps extends AuthFormBaseProps {
    signInHref?: string;
    onSuccess?(): void;
}
export declare function RegisterForm({ project, mark, action, unavailable, signInHref, onSuccess }: RegisterFormProps): import("react").JSX.Element;
//# sourceMappingURL=register-form.d.ts.map
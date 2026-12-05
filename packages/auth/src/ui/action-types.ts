import type { AuthFieldErrorKey, AuthFormErrorKey, AuthProjectContext } from '../core/types.js';

export type AuthActionResult =
  | { ok: true; status?: 'check-email' | 'done' }
  | {
      ok: false;
      error?: AuthFormErrorKey;
      fieldErrors?: Partial<Record<string, AuthFieldErrorKey>>;
      referenceCode?: string;
    };

export interface AuthFormBaseProps {
  project?: AuthProjectContext | null;
  mark?: React.ReactNode;
  /** The host's server action. Storybook and tests pass a stub. */
  action(input: Record<string, string>): Promise<AuthActionResult>;
  /** Service is not configured: keep the form visible and show the warning. */
  unavailable?: boolean;
}

export function focusField(id: string): void {
  const element = document.getElementById(id);
  element?.focus();
  element?.scrollIntoView({ block: 'center' });
}

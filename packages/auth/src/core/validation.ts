// Client-side field validation shared by every auth form. Rules match the vaultessed database checks
// and the Designer spec; server rules remain authoritative.
import type { AuthFieldErrorKey } from './types.js';

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const DISPLAY_NAME_MAX = 100;

export function countGraphemes(value: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return [...segmenter.segment(value)].length;
  }
  return [...value].length;
}

export function validateIdentifier(value: string): AuthFieldErrorKey | undefined {
  return value.trim().length === 0 ? 'auth.error.required.identifier' : undefined;
}

export function validateRequiredPassword(value: string): AuthFieldErrorKey | undefined {
  return value.length === 0 ? 'auth.error.required.password' : undefined;
}

export function validateEmail(value: string): AuthFieldErrorKey | undefined {
  const email = value.trim();
  if (email.length === 0) return 'auth.error.required.email';
  return EMAIL_PATTERN.test(email) ? undefined : 'auth.error.email.invalid';
}

export function validateUsername(value: string): AuthFieldErrorKey | undefined {
  const username = value.trim().toLowerCase();
  if (username.length === 0) return 'auth.error.required.username';
  if (username.length < 3 || username.length > 20) return 'auth.error.username.length';
  return USERNAME_PATTERN.test(username) ? undefined : 'auth.error.username.pattern';
}

export function validateDisplayName(value: string): AuthFieldErrorKey | undefined {
  const name = value.trim();
  if (name.length === 0) return 'auth.error.required.displayName';
  return countGraphemes(name) > DISPLAY_NAME_MAX ? 'auth.error.displayName.tooLong' : undefined;
}

export function validateNewPassword(value: string): AuthFieldErrorKey | undefined {
  if (value.length === 0) return 'auth.error.required.password';
  if (value.length < PASSWORD_MIN) return 'auth.error.password.tooShort';
  if (value.length > PASSWORD_MAX) return 'auth.error.password.tooLong';
  return undefined;
}

export function validateConfirmPassword(password: string, confirm: string): AuthFieldErrorKey | undefined {
  if (confirm.length === 0) return 'auth.error.required.confirm';
  return password === confirm ? undefined : 'auth.error.confirm.mismatch';
}

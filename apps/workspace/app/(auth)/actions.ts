'use server';
// Hub server actions. Next server actions already reject cross-origin form posts, and every session
// cookie is SameSite=Lax; no state-changing work happens on a GET.
import { redirect } from 'next/navigation';
import {
  signInWithUsername,
  registerAccount,
  requestPasswordReset,
  updatePassword,
  updateDisplayName,
  changePassword,
  signOutEverywhere,
  HubAuthError,
  createHubSessionCookies,
  clearHubSessionCookies,
} from '@pongpakbn/auth/hub';
import { mapAuthError } from '@pongpakbn/auth/core';
import type { AuthActionResult } from '@pongpakbn/auth';
import { sanitizeNextPath, validateConfirmPassword, validateDisplayName, validateNewPassword } from '@pongpakbn/auth/core';
import { hubAuth } from '@/lib/auth';
import { applySetCookies as applyCookies, currentHubSession } from '@/lib/hub';

function destination(authorizationId: string | undefined, next: string | undefined): string {
  if (authorizationId) return `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
  return sanitizeNextPath(next) ?? '/';
}

export async function signInAction(
  context: { authorizationId?: string; next?: string },
  input: Record<string, string>,
): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  try {
    const tokens = await signInWithUsername({
      identifier: input.identifier ?? '',
      password: input.password ?? '',
      config: hubAuth,
    });
    await applyCookies(createHubSessionCookies(hubAuth, tokens));
    redirect(destination(context.authorizationId, context.next));
  } catch (error) {
    if (error instanceof HubAuthError) {
      const mapped = mapAuthError(error.code);
      if (mapped === 'auth.error.signIn.invalid') {
        return { ok: false, error: 'auth.error.signIn.invalid', fieldErrors: {} };
      }
      return { ok: false, error: mapped };
    }
    // redirect() throws a control-flow error that must not be swallowed.
    throw error;
  }
}

export async function registerAction(
  context: { authorizationId?: string; next?: string },
  input: Record<string, string>,
): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  try {
    const result = await registerAccount({
      username: input.username ?? '',
      displayName: input.displayName ?? '',
      email: input.email ?? '',
      password: input.password ?? '',
      config: hubAuth,
    });
    if (result.tokens) {
      await applyCookies(createHubSessionCookies(hubAuth, result.tokens));
      redirect(destination(context.authorizationId, context.next));
    }
    return { ok: true, status: 'check-email' };
  } catch (error) {
    if (error instanceof HubAuthError) {
      if (error.code === 'username_taken') {
        return { ok: false, fieldErrors: { username: 'auth.error.username.taken' } };
      }
      return { ok: false, error: mapAuthError(error.code) };
    }
    throw error;
  }
}

export async function forgotAction(_context: { next?: string }, input: Record<string, string>): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  await requestPasswordReset({ email: input.email ?? '', config: hubAuth });
  return { ok: true };
}

export async function resetAction(_context: { next?: string }, input: Record<string, string>): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const session = await currentHubSession();
  if (!session) return { ok: false, error: 'auth.error.unavailable' };
  const updated = await updatePassword({ accessToken: session.accessToken, password: input.password ?? '', config: hubAuth });
  if (!updated) return { ok: false, error: 'auth.error.generic' };
  return { ok: true };
}

/** Sign out at the hub: revoke every session, clear the hub cookies, then show the signed-out page. */
export async function signOutAction(): Promise<void> {
  if (hubAuth) {
    const session = await currentHubSession();
    if (session) await signOutEverywhere({ accessToken: session.accessToken, config: hubAuth });
    await applyCookies(clearHubSessionCookies(hubAuth));
  }
  redirect('/logged-out');
}

export async function saveProfileAction(input: { displayName: string }): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const session = await currentHubSession();
  if (!session) return { ok: false, error: 'auth.error.generic' };
  const invalid = validateDisplayName(input.displayName ?? '');
  if (invalid) return { ok: false, fieldErrors: { displayName: invalid } };
  const saved = await updateDisplayName({ accessToken: session.accessToken, displayName: input.displayName, config: hubAuth });
  return saved ? { ok: true } : { ok: false, error: 'auth.error.generic' };
}

export async function changePasswordAction(input: { currentPassword: string; password: string; confirmPassword: string }): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const session = await currentHubSession();
  if (!session?.user.email) return { ok: false, error: 'auth.error.generic' };
  const fieldErrors = {
    password: validateNewPassword(input.password ?? ''),
    confirmPassword: validateConfirmPassword(input.password ?? '', input.confirmPassword ?? ''),
  };
  if (fieldErrors.password || fieldErrors.confirmPassword) return { ok: false, fieldErrors };
  const result = await changePassword({
    accessToken: session.accessToken,
    email: session.user.email,
    currentPassword: input.currentPassword ?? '',
    newPassword: input.password,
    config: hubAuth,
  });
  if (result === 'wrong_current') return { ok: false, fieldErrors: { currentPassword: 'auth.error.password.wrongCurrent' } };
  return result === 'ok' ? { ok: true } : { ok: false, error: 'auth.error.generic' };
}

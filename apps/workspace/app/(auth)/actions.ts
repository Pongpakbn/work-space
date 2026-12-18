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
  deleteAccount,
  signOutEverywhere,
  HubAuthError,
  createHubSessionCookies,
  clearHubSessionCookies,
} from '@pongpakbn/auth/hub';
import {
  mapAuthError,
  sanitizeNextPath,
  validateConfirmPassword,
  validateDisplayName,
  validateEmail,
  validateNewPassword,
  validateRequiredPassword,
  validateUsername,
} from '@pongpakbn/auth/core';
import type { AuthActionResult } from '@pongpakbn/auth';
import { isCatAvatarId } from '@pongpakbn/cat-avatars';
import { hubAuth } from '@/lib/auth';
import { applySetCookies as applyCookies, currentHubSessionWithRefresh, refreshCurrentHubSession } from '@/lib/hub';

function destination(authorizationId: string | undefined, next: string | undefined): string {
  if (authorizationId) return `/oauth/consent/?authorization_id=${encodeURIComponent(authorizationId)}`;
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
    // An authorization visit must be a real page load: the consent page uses up its one-time id and then sends the
    // browser on to the project. A server-action redirect would fetch that page in the background first (using the id)
    // and then load it again, which shows "This link no longer works". The form navigates instead (see AuthRedirect).
    if (context.authorizationId) return { ok: true, status: 'done' };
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
  const fieldErrors = {
    username: validateUsername(input.username ?? ''),
    displayName: validateDisplayName(input.displayName ?? ''),
    email: validateEmail(input.email ?? ''),
    password: validateNewPassword(input.password ?? ''),
    confirmPassword: validateConfirmPassword(input.password ?? '', input.confirmPassword ?? ''),
  };
  if (Object.values(fieldErrors).some(Boolean)) return { ok: false, fieldErrors };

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
      if (context.authorizationId) return { ok: true, status: 'done' };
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
  const emailError = validateEmail(input.email ?? '');
  if (emailError) return { ok: false, fieldErrors: { email: emailError } };
  await requestPasswordReset({ email: input.email ?? '', config: hubAuth });
  return { ok: true };
}

export async function resetAction(_context: { next?: string }, input: Record<string, string>): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const fieldErrors = {
    password: validateNewPassword(input.password ?? ''),
    confirmPassword: validateConfirmPassword(input.password ?? '', input.confirmPassword ?? ''),
  };
  if (fieldErrors.password || fieldErrors.confirmPassword) return { ok: false, fieldErrors };

  const { session } = await currentHubSessionWithRefresh();
  if (!session) return { ok: false, error: 'auth.error.unavailable' };
  const updated = await updatePassword({ accessToken: session.accessToken, password: input.password ?? '', config: hubAuth });
  if (!updated) return { ok: false, error: 'auth.error.generic' };
  return { ok: true };
}

/** Sign out at the hub: revoke every session, clear the hub cookies, then show the signed-out page. */
export async function signOutAction(): Promise<void> {
  if (hubAuth) {
    const { session } = await currentHubSessionWithRefresh();
    if (session) {
      const revoked = await signOutEverywhere({ accessToken: session.accessToken, config: hubAuth });
      if (!revoked) throw new Error('Global sign-out failed');
    }
    await applyCookies(clearHubSessionCookies(hubAuth));
  }
  redirect('/logged-out/');
}

export async function saveProfileAction(input: { displayName: string; avatar?: string | null }): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const { session } = await currentHubSessionWithRefresh();
  if (!session) return { ok: false, error: 'auth.error.generic' };
  const invalid = validateDisplayName(input.displayName ?? '');
  if (invalid) return { ok: false, fieldErrors: { displayName: invalid } };
  // Only a catalogue id or null (initials) is stored; anything else is ignored rather than trusted.
  const avatar = input.avatar === undefined ? undefined : input.avatar !== null && isCatAvatarId(input.avatar) ? input.avatar : null;
  const saved = await updateDisplayName({ accessToken: session.accessToken, displayName: input.displayName, avatar, config: hubAuth });
  if (!saved) return { ok: false, error: 'auth.error.generic' };
  await refreshCurrentHubSession(session.refreshToken);
  return { ok: true };
}

export async function changePasswordAction(input: { currentPassword: string; password: string; confirmPassword: string }): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const { session } = await currentHubSessionWithRefresh();
  if (!session?.user.email) return { ok: false, error: 'auth.error.generic' };
  const currentPassword = input.currentPassword ?? '';
  const password = input.password ?? '';
  const confirmPassword = input.confirmPassword ?? '';
  const fieldErrors = {
    currentPassword: validateRequiredPassword(currentPassword),
    password: validateNewPassword(password) ?? (password === currentPassword ? 'auth.error.password.same' as const : undefined),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  };
  if (fieldErrors.currentPassword || fieldErrors.password || fieldErrors.confirmPassword) return { ok: false, fieldErrors };
  const result = await changePassword({
    accessToken: session.accessToken,
    email: session.user.email,
    currentPassword,
    newPassword: password,
    config: hubAuth,
  });
  if (result === 'wrong_current') return { ok: false, fieldErrors: { currentPassword: 'auth.error.password.wrongCurrent' } };
  return result === 'ok' ? { ok: true } : { ok: false, error: 'auth.error.generic' };
}

/**
 * Permanently delete the account. The server compares the typed email with the session's own email and
 * re-checks the password, so a forged request cannot delete someone else's account or skip either check.
 */
export async function deleteAccountAction(input: { email: string; password: string }): Promise<AuthActionResult> {
  if (!hubAuth) return { ok: false, error: 'auth.error.unavailable' };
  const { session } = await currentHubSessionWithRefresh();
  const email = session?.user.email;
  if (!session || !email) return { ok: false, error: 'auth.error.generic' };
  if ((input.email ?? '').trim().toLowerCase() !== email.toLowerCase() || !(input.password ?? '')) return { ok: false, error: 'auth.error.generic' };
  const result = await deleteAccount({ userId: session.user.id, email, password: input.password, config: hubAuth });
  if (result === 'wrong_password') return { ok: false, fieldErrors: { password: 'auth.error.password.wrongCurrent' } };
  if (result !== 'ok') return { ok: false, error: 'auth.error.generic' };
  await applyCookies(clearHubSessionCookies(hubAuth));
  return { ok: true };
}

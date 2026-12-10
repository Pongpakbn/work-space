import { describe, expect, it } from 'vitest';
import { authPolicy, hasAccess, isProtectedPath, matchesPath } from './policy.js';
import { classifyAuthError, mapAuthError } from './errors.js';
import { parseCookies, serializeCookie } from './cookies.js';
import { createLoginTransaction, parseTransaction, serializeTransaction, transactionExpired } from './transaction.js';
import { validateConfirmPassword, validateDisplayName, validateEmail, validateNewPassword, validateUsername } from './validation.js';

describe('authPolicy', () => {
  it('is required when configured, in every environment', () => {
    expect(authPolicy({ configured: true, nodeEnv: 'production' })).toBe('required');
    expect(authPolicy({ configured: true, nodeEnv: 'development' })).toBe('required');
  });

  it('is open in development without configuration', () => {
    expect(authPolicy({ configured: false, nodeEnv: 'development' })).toBe('open');
    expect(authPolicy({ configured: false, nodeEnv: 'test' })).toBe('open');
  });

  it('fails closed in production without configuration', () => {
    expect(authPolicy({ configured: false, nodeEnv: 'production' })).toBe('misconfigured');
  });
});

describe('path policy', () => {
  it('matches prefixes, not partial segments', () => {
    expect(matchesPath('/expenses/2026', ['/expenses'])).toBe(true);
    expect(matchesPath('/expenses-archive', ['/expenses'])).toBe(false);
    expect(matchesPath('/anything', ['/'])).toBe(true);
  });

  it('lets public paths win', () => {
    expect(isProtectedPath('/wds-workspace.json', ['/'], ['/wds-workspace.json'])).toBe(false);
    expect(isProtectedPath('/expenses', ['/'], ['/wds-workspace.json'])).toBe(true);
  });
});

describe('hasAccess', () => {
  it('admits any user for any-user projects and only listed ids otherwise', () => {
    expect(hasAccess({ id: 'u1' }, { kind: 'any-user' })).toBe(true);
    expect(hasAccess({ id: 'u1' }, { kind: 'user-ids', userIds: ['u1'] })).toBe(true);
    expect(hasAccess({ id: 'u2' }, { kind: 'user-ids', userIds: ['u1'] })).toBe(false);
    expect(hasAccess({ id: 'u2' }, { kind: 'user-ids', userIds: [] })).toBe(false);
  });
});

describe('auth error mapping', () => {
  it('maps provider messages without leaking them', () => {
    expect(mapAuthError('Invalid login credentials')).toBe('auth.error.signIn.invalid');
    expect(mapAuthError('Email not confirmed')).toBe('auth.error.signIn.invalid');
    expect(mapAuthError('email rate limit exceeded')).toBe('auth.error.rateLimited');
    expect(mapAuthError('rate_limited')).toBe('auth.error.rateLimited');
    expect(mapAuthError('Failed to fetch')).toBe('auth.error.network');
    expect(mapAuthError('network')).toBe('auth.error.network');
    expect(mapAuthError('unavailable')).toBe('auth.error.unavailable');
    expect(mapAuthError('offline')).toBe('auth.error.offline');
    expect(mapAuthError('some internal detail')).toBe('auth.error.generic');
    expect(mapAuthError({ code: 'otp_expired', message: 'Token has expired' })).toBe('auth.error.generic');
    expect(classifyAuthError('Invalid login credentials')).toBe('invalid_credentials');
  });
});

describe('cookies', () => {
  it('returns a null-prototype map and keeps the first value for duplicate cookie names', () => {
    const parsed = parseCookies('a=first; a=second; b=val%2Fue');
    expect(Object.getPrototypeOf(parsed)).toBeNull();
    expect(parsed.a).toBe('first');
    expect(parsed.b).toBe('val/ue');
  });

  it('emits HttpOnly exactly once', () => {
    const cookie = serializeCookie('__Host-wds-at', 'tok', { secure: true, maxAge: 60 });
    expect(cookie.match(/HttpOnly/g)).toHaveLength(1);
  });
});

describe('login transaction', () => {
  it('creates a transaction with a safe return path', async () => {
    const transaction = await createLoginTransaction({ returnTo: '//evil.com' });
    expect(transaction.returnTo).toBe('/');
    expect(parseTransaction(serializeTransaction(transaction))).toEqual(transaction);
  });

  it('rejects a tampered cookie that points off-site', async () => {
    const transaction = await createLoginTransaction({ returnTo: '/expenses' });
    const tampered = JSON.stringify({ ...transaction, returnTo: '//evil.com' });
    expect(parseTransaction(tampered)).toBeNull();
  });

  it('expires after ten minutes and rejects a future timestamp', async () => {
    const transaction = await createLoginTransaction({ now: 1_000_000 });
    expect(transactionExpired(transaction, 1_000_000 + 600_001)).toBe(true);
    expect(transactionExpired(transaction, 1_000_000 + 599_000)).toBe(false);
    expect(transactionExpired({ ...transaction, createdAt: 2_000_000 }, 1_000_000)).toBe(true);
  });

  it('rejects malformed cookies', () => {
    expect(parseTransaction('not json')).toBeNull();
    expect(parseTransaction('{}')).toBeNull();
    expect(parseTransaction(null)).toBeNull();
  });
});

describe('form validation', () => {
  it('validates usernames like the database check', () => {
    expect(validateUsername('pong.pak_1')).toBeUndefined();
    expect(validateUsername('ab')).toBe('auth.error.username.length');
    expect(validateUsername('a'.repeat(21))).toBe('auth.error.username.length');
    expect(validateUsername('Has Space')).toBe('auth.error.username.pattern');
    expect(validateUsername('')).toBe('auth.error.required.username');
  });

  it('validates email shape and trims', () => {
    expect(validateEmail('  name@example.com ')).toBeUndefined();
    expect(validateEmail('name@example')).toBe('auth.error.email.invalid');
    expect(validateEmail('')).toBe('auth.error.required.email');
  });

  it('validates password length and confirmation', () => {
    expect(validateNewPassword('short')).toBe('auth.error.password.tooShort');
    expect(validateNewPassword('a'.repeat(73))).toBe('auth.error.password.tooLong');
    expect(validateNewPassword('long-enough')).toBeUndefined();
    expect(validateConfirmPassword('long-enough', 'different')).toBe('auth.error.confirm.mismatch');
    expect(validateConfirmPassword('long-enough', '')).toBe('auth.error.required.confirm');
  });

  it('counts display-name graphemes for Thai text', () => {
    expect(validateDisplayName('ก'.repeat(100))).toBeUndefined();
    expect(validateDisplayName('ก'.repeat(101))).toBe('auth.error.displayName.tooLong');
  });
});

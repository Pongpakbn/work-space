// Shared value types for every entry of @pongpakbn/auth.
export type AuthLang = 'th' | 'en';

export interface AuthUser {
  /** Supabase user id (the JWT `sub` claim). */
  id: string;
  email?: string;
  username?: string;
  displayName?: string;
  /** A cat avatar id chosen on the account page; absent means initials. */
  avatar?: string;
}

export interface WorkspaceSession {
  user: AuthUser;
  /** Epoch milliseconds. */
  expiresAt: number;
}

export interface RegisteredProject {
  id: string;
  name: string;
  /** Host only, e.g. `vaultessed.vercel.app`; never a full URL from a request. */
  host: string;
  /** The exact registered callback, used by the hub after a consent approval. */
  redirectUri: string;
  returnOrigin: string;
}

export interface AuthProjectContext {
  id: string;
  name: string;
  host: string;
}

/** Field-level failures use these stable keys, never server message text. */
export type AuthFieldErrorKey =
  | 'auth.error.required.identifier'
  | 'auth.error.required.password'
  | 'auth.error.required.username'
  | 'auth.error.required.displayName'
  | 'auth.error.required.email'
  | 'auth.error.required.confirm'
  | 'auth.error.email.invalid'
  | 'auth.error.username.length'
  | 'auth.error.username.pattern'
  | 'auth.error.username.taken'
  | 'auth.error.displayName.tooLong'
  | 'auth.error.password.tooShort'
  | 'auth.error.password.tooLong'
  | 'auth.error.password.weak'
  | 'auth.error.password.same'
  | 'auth.error.password.wrongCurrent'
  | 'auth.error.confirm.mismatch';

/** Form-level failures map to a title/body pair in the message catalogue. */
export type AuthFormErrorKey =
  | 'auth.error.signIn.invalid'
  | 'auth.error.rateLimited'
  | 'auth.error.offline'
  | 'auth.error.network'
  | 'auth.error.unavailable'
  | 'auth.error.generic';

export type AuthResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { value?: T } : { value: T }))
  | {
      ok: false;
      error?: AuthFormErrorKey;
      fieldErrors?: Partial<Record<string, AuthFieldErrorKey>>;
      referenceCode?: string;
    };

'use client';
// Session state for projects: ready, the signed-in user, and a global sign-out.
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AuthUser } from '../core/types.js';
import { createTokenCache, signOut as performSignOut, type TokenCache } from './token.js';

export interface WorkspaceSessionState {
  ready: boolean;
  user: AuthUser | null;
  signOut(): Promise<boolean>;
  /** Clear the cached token and re-read the session from the project's token route. */
  refresh(): Promise<void>;
}

const SessionContext = createContext<WorkspaceSessionState | null>(null);

export interface WorkspaceAuthProviderProps {
  children: ReactNode;
  /** Token route in a project, or a same-origin session route in the hub. */
  tokenUrl?: string;
  logoutUrl?: string;
  fetch?: typeof fetch;
  /** Recheck on window focus so a sign-out elsewhere is noticed when the user comes back. */
  recheckOnFocus?: boolean;
}

export function WorkspaceAuthProvider({ children, tokenUrl = '/auth/token', logoutUrl = '/auth/logout', fetch: fetchImpl, recheckOnFocus = true }: WorkspaceAuthProviderProps) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const mounted = useRef(true);
  const cache = useMemo<TokenCache>(() => createTokenCache({ url: tokenUrl, fetch: fetchImpl }), [tokenUrl, fetchImpl]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    cache.getUser().then((next) => {
      if (!active) return;
      setUser(next);
      setReady(true);
    });
    return () => { active = false; };
  }, [cache]);

  useEffect(() => {
    if (!recheckOnFocus) return;
    let active = true;
    const onFocus = () => {
      cache.clear();
      cache.getUser().then((next) => {
        if (active) setUser(next);
      });
    };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [cache, recheckOnFocus]);

  const refresh = useCallback(async () => {
    cache.clear();
    const next = await cache.getUser();
    if (mounted.current) {
      setUser(next);
      setReady(true);
    }
  }, [cache]);

  const signOut = useCallback(async () => {
    const ok = await performSignOut({ logoutUrl, fetch: fetchImpl });
    if (ok && mounted.current) setUser(null);
    return ok;
  }, [logoutUrl, fetchImpl]);

  const value = useMemo(() => ({ ready, user, signOut, refresh }), [ready, user, signOut, refresh]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useWorkspaceSession(): WorkspaceSessionState {
  const context = use(SessionContext);
  if (!context) throw new Error('useWorkspaceSession() must be used inside <WorkspaceAuthProvider>.');
  return context;
}

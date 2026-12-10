'use client';

import { useEffect, useState } from 'react';
import { AccountMenu } from '@pongpakbn/auth';
import { Button } from '@pongpakbn/ui';
import { getCatAvatarSrc, isCatAvatarId } from '@pongpakbn/cat-avatars';
import type { AuthUser } from '@pongpakbn/auth';

type State = { ready: false } | { ready: true; user: AuthUser | null };

/** The catalogue is public and static; this asks the hub session endpoint after paint instead of on the server. */
export function HeaderAuth() {
  const [state, setState] = useState<State>({ ready: false });

  useEffect(() => {
    let active = true;
    const load = () => {
      fetch('/auth/session/', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (response) => {
          if (!active) return;
          if (!response.ok) {
            setState({ ready: true, user: null });
            return;
          }
          const body = (await response.json()) as { user?: AuthUser };
          setState({ ready: true, user: body.user ?? null });
        })
        .catch(() => { if (active) setState({ ready: true, user: null }); });
    };
    load();
    window.addEventListener('focus', load);
    return () => {
      active = false;
      window.removeEventListener('focus', load);
    };
  }, []);

  if (!state.ready) return <span className="inline-block h-control-md w-[5.5rem]" aria-hidden="true" />;
  if (!state.user) {
    return (
      <Button variant="secondary" size="sm" asChild>
        <a href="/login/">Sign in</a>
      </Button>
    );
  }
  return <AccountMenu user={state.user} avatarSrc={state.user.avatar && isCatAvatarId(state.user.avatar) ? getCatAvatarSrc(state.user.avatar) : undefined} accountHref="/account/" compact logoutUrl="/auth/logout/" />;
}

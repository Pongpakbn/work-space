'use client';
import { LoginForm, RegisterForm } from '@pongpakbn/auth';
import type { ComponentProps } from 'react';

// After signing in during an authorization, load the consent page as a full navigation. See signInAction.
const goTo = (href: string | undefined) => () => {
  if (href) window.location.assign(href);
};

export function LoginWithRedirect({ successHref, ...props }: ComponentProps<typeof LoginForm> & { successHref?: string }) {
  return <LoginForm {...props} onSuccess={goTo(successHref)} />;
}

export function RegisterWithRedirect({ successHref, ...props }: ComponentProps<typeof RegisterForm> & { successHref?: string }) {
  return <RegisterForm {...props} onSuccess={goTo(successHref)} />;
}

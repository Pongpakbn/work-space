import { cookies } from 'next/headers';
import type { AuthLang } from '@pongpakbn/auth';
import { translate } from '@pongpakbn/auth';
import { AUTH_LANGUAGE_COOKIE } from '@pongpakbn/auth/core';

export async function readAuthLang(): Promise<AuthLang> {
  const jar = await cookies();
  return jar.get(AUTH_LANGUAGE_COOKIE)?.value === 'en' ? 'en' : 'th';
}

export function t(lang: AuthLang, key: string, vars: Record<string, string | number> = {}): string {
  return translate(lang, key, vars);
}

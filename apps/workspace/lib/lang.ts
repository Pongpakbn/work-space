import type { AuthLang } from '@pongpakbn/auth';
import { translate } from '@pongpakbn/auth';

/**
 * The Workspace's sign-in and account screens are in English, like the rest of the Workspace. Kept async so callers do
 * not change if a language choice comes back. Thai copy stays in @pongpakbn/auth for projects that pass lang="th".
 */
export async function readAuthLang(): Promise<AuthLang> {
  return 'en';
}

export function t(lang: AuthLang, key: string, vars: Record<string, string | number> = {}): string {
  return translate(lang, key, vars);
}

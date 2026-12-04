import type { Metadata } from 'next';
import { AuthLayout } from '@pongpakbn/auth';
import { readAuthLang } from '@/lib/lang';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Only this route group reads cookies, so the catalogue stays statically prerendered.
export default async function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  const lang = await readAuthLang();
  return <AuthLayout lang={lang}>{children}</AuthLayout>;
}

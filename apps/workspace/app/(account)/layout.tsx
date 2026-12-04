import type { Metadata } from 'next';
import { AuthLayout } from '@pongpakbn/auth';
import { readAuthLang } from '@/lib/lang';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AccountGroupLayout({ children }: { children: React.ReactNode }) {
  const lang = await readAuthLang();
  return <AuthLayout lang={lang} width="page">{children}</AuthLayout>;
}

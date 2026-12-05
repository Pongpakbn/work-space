import { ForgotPasswordForm } from '@pongpakbn/auth';
import { authConfigured } from '@/lib/auth';
import { forgotAction } from '../actions';

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? params.next : undefined;
  return <ForgotPasswordForm action={forgotAction.bind(null, { next })} unavailable={!authConfigured} />;
}

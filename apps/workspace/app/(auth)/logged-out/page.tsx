import { SignedOutNotice } from '@pongpakbn/auth';
import { findReturnProject } from '@pongpakbn/auth/hub';
import { authClients } from '@/lib/auth';

export default async function LoggedOutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const returnOrigin = typeof params.return === 'string' ? params.return : undefined;
  const project = returnOrigin ? findReturnProject(returnOrigin, authClients) : null;

  return <SignedOutNotice returnProject={project} accessTokenMinutes={10} />;
}

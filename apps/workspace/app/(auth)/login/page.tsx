import { LoginForm } from '@pongpakbn/auth';
import { findClientByClientId } from '@pongpakbn/auth/hub';
import { authClients, authConfigured } from '@/lib/auth';
import { WORKSPACE_PERCH_SRC } from '@/lib/project-logos';
import { signInAction } from '../actions';

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const authorizationId = typeof params.authorization_id === 'string' ? params.authorization_id : undefined;
  const next = typeof params.next === 'string' ? params.next : undefined;
  const clientId = typeof params.client_id === 'string' ? params.client_id : undefined;
  const client = clientId ? findClientByClientId(authClients, clientId) : null;
  const project = client && client.returnOrigins[0]
    ? { id: client.projectId, name: client.name, host: new URL(client.returnOrigins[0]).host }
    : null;

  return (
    <LoginForm
      project={project}
      action={signInAction.bind(null, { authorizationId, next })}
      unavailable={!authConfigured}
      mascotSrc={WORKSPACE_PERCH_SRC}
    />
  );
}

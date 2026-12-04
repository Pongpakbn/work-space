// Hub-only auth wiring. The service role key is read here and used only by the username lookup inside
// @pongpakbn/auth/hub; it is never passed to a client component. Without configuration the catalogue still
// builds and every auth page shows "sign-in is not configured".
import { buildAllowList, type AuthClient } from '@pongpakbn/auth/hub';
import { defineHubAuth, readHubAuthEnv, type HubAuthConfig } from '@pongpakbn/auth/config';
import authData from '../data/auth.generated.json';

function createConfig(): HubAuthConfig | null {
  const env = readHubAuthEnv(process.env);
  if (!env) return null;
  try {
    return defineHubAuth(env);
  } catch {
    return null;
  }
}

export const hubAuth = createConfig();
export const authClients = buildAllowList((authData.clients ?? []) as AuthClient[]);
export const authConfigured = hubAuth !== null;

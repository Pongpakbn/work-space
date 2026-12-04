import type { RegisteredProject } from '../core/types.js';
export interface AuthClient {
    projectId: string;
    name: string;
    clientId: string;
    redirectUris: readonly string[];
    returnOrigins: readonly string[];
}
export type ConsentDecision = {
    approved: true;
    client: AuthClient;
    redirectUri: string;
} | {
    approved: false;
    reason: 'unknown_client' | 'redirect_mismatch' | 'invalid_request';
};
export declare function buildAllowList(entries: readonly AuthClient[]): readonly AuthClient[];
export declare function findClientByClientId(clients: readonly AuthClient[], clientId: unknown): AuthClient | null;
/** A project may be approved only when the client is registered and the URI is one of its exact URIs. */
export declare function decideConsent(input: {
    clientId: unknown;
    redirectUri: unknown;
    clients: readonly AuthClient[];
    allowLocalhost?: boolean;
}): ConsentDecision;
/**
 * An authorization that GoTrue already approved comes back as a full callback URL (with code and state).
 * It may be followed only when its origin and path equal a registered redirect URI of some client.
 */
export declare function decideRedirect(input: {
    redirectUrl: unknown;
    clients: readonly AuthClient[];
    allowLocalhost?: boolean;
}): ConsentDecision;
/** `/logged-out?return=` shows a project link only for an exact registered origin. */
export declare function findReturnProject(returnOrigin: unknown, clients: readonly AuthClient[]): {
    projectId: string;
    name: string;
    origin: string;
} | null;
export declare function clientsFromRegistry(projects: readonly RegisteredProject[], clientIds: Readonly<Record<string, string>>): AuthClient[];
//# sourceMappingURL=allow-list.d.ts.map
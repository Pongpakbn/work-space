import type { AccessPolicy } from '../core/policy.js';
import type { RegisteredProject } from '../core/types.js';
export interface ProjectAuthOptions {
    projectId: string;
    /** This project's origin, no trailing slash. Never taken from the Host header. */
    appUrl: string;
    /** The Workspace hub origin, no trailing slash. */
    hubUrl: string;
    /** Identity project URL, e.g. https://<ref>.supabase.co */
    issuerUrl: string;
    clientId: string;
    /** Server-only. Never NEXT_PUBLIC_. */
    clientSecret: string;
    protectedPaths?: readonly string[];
    publicPaths?: readonly string[];
    access?: AccessPolicy;
    /** Expose GET /auth/token for browser data reads. */
    browserToken?: boolean;
    /** Access token lifetime, used by the proxy's refresh window and the signed-out copy. */
    accessTokenMinutes?: number;
    /** Local development only. Never true in a production build. */
    allowLocalhost?: boolean;
}
export interface ProjectAuthConfig extends Required<Omit<ProjectAuthOptions, 'access'>> {
    access: AccessPolicy;
    configured: true;
}
export interface HubAuthOptions {
    siteUrl: string;
    issuerUrl: string;
    publishableKey: string;
    /** Service role, used only for the username-to-email lookup. */
    serviceRoleKey?: string;
    /** Reviewed registry entries; the only source of redirect URIs and project names. */
    projects?: readonly RegisteredProject[];
    accessTokenMinutes?: number;
    allowLocalhost?: boolean;
}
export interface HubAuthConfig extends Required<Omit<HubAuthOptions, 'serviceRoleKey'>> {
    serviceRoleKey: string;
    configured: boolean;
}
export declare function defineProjectAuth(options: ProjectAuthOptions): ProjectAuthConfig;
export declare function defineHubAuth(options: HubAuthOptions): HubAuthConfig;
/** Read names from env without throwing: a missing hub configuration keeps the catalogue usable. */
export declare function readHubAuthEnv(env?: Record<string, string | undefined>): HubAuthOptions | null;
export declare function readProjectAuthEnv(env: Record<string, string | undefined>, projectId: string): ProjectAuthOptions | null;
//# sourceMappingURL=index.d.ts.map
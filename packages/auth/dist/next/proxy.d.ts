import type { ProjectAuthConfig } from '../config/index.js';
import type { AuthUser, WorkspaceSession } from '../core/types.js';
import { type AuthRouteDeps } from './routes.js';
export interface AuthProxyResult {
    type: 'next' | 'redirect' | 'deny' | 'misconfigured';
    user?: AuthUser;
    session?: WorkspaceSession;
    location?: string;
    status?: 403 | 503;
    /** Set-Cookie values the caller must attach to whatever response it returns. */
    cookies: string[];
}
export declare function buildLoginUrl(config: ProjectAuthConfig, returnTo: string): string;
export declare function authProxy(request: Request, config: ProjectAuthConfig, deps?: AuthRouteDeps): Promise<AuthProxyResult>;
/** Server components and server actions call this again: defence in depth, like the existing layouts. */
export declare function getSession(request: Request, config: ProjectAuthConfig, deps?: AuthRouteDeps): Promise<WorkspaceSession | null>;
export declare function requireSession(request: Request, config: ProjectAuthConfig, deps?: AuthRouteDeps): Promise<WorkspaceSession | null>;
export declare function misconfiguredResponse(): AuthProxyResult;
/** Attach the Set-Cookie values from a proxy result to the response the app is about to return. */
export declare function applyAuthCookies(response: Response, cookies: readonly string[]): Response;
export declare function proxyPolicy(config: ProjectAuthConfig | null, nodeEnv: string | undefined): import("../core/policy.js").AuthMode;
//# sourceMappingURL=proxy.d.ts.map
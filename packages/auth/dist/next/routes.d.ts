import type { ProjectAuthConfig } from '../config/index.js';
import type { AuthUser, WorkspaceSession } from '../core/types.js';
import { type JwtClaims } from './jwt.js';
export interface AuthRouteDeps {
    fetch?: typeof fetch;
    /** Test hook: replace JWT verification with a deterministic check. */
    verifyToken?: (token: string, nonce?: string) => Promise<JwtClaims | null>;
}
export interface AuthRoutes {
    login(request: Request): Promise<Response>;
    callback(request: Request): Promise<Response>;
    logout(request: Request): Promise<Response>;
    token(request: Request): Promise<Response>;
}
export declare function userFromClaims(claims: JwtClaims): AuthUser;
export declare function createAuthRoutes(config: ProjectAuthConfig, deps?: AuthRouteDeps): AuthRoutes;
export declare function sessionFromClaims(claims: JwtClaims): WorkspaceSession;
//# sourceMappingURL=routes.d.ts.map
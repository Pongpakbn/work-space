export interface JwtClaims {
    sub: string;
    email?: string;
    exp: number;
    iat?: number;
    iss?: string;
    aud?: string | string[];
    client_id?: string;
    azp?: string;
    nonce?: string;
    user_metadata?: Record<string, unknown>;
}
export interface JwtVerifyOptions {
    issuerUrl: string;
    clientId: string;
    /** ID token nonce to match, when the token came from an authorization code exchange. */
    nonce?: string;
    /** Clock skew allowance in seconds. */
    clockSkewSeconds?: number;
    fetch?: typeof fetch;
}
export type JwtVerifyResult = {
    valid: true;
    claims: JwtClaims;
} | {
    valid: false;
    reason: string;
};
export declare function verifyJwt(token: string, options: JwtVerifyOptions): Promise<JwtVerifyResult>;
/** Test hook: clear the in-process JWKS cache. */
export declare function clearJwksCache(): void;
//# sourceMappingURL=jwt.d.ts.map
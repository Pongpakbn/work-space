export interface PkcePair {
    verifier: string;
    challenge: string;
    method: 'S256';
}
/** 32 random bytes -> 43 base64url characters, inside RFC 7636's 43..128 range. */
export declare function createCodeVerifier(): string;
export declare function createCodeChallenge(verifier: string): Promise<string>;
export declare function createPkcePair(): Promise<PkcePair>;
export declare function isValidCodeVerifier(verifier: string): boolean;
//# sourceMappingURL=pkce.d.ts.map
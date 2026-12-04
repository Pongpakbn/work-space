export interface AuthedFetchOptions {
    baseUrl: string;
    accessToken: string;
    apikey?: string;
    fetch?: typeof fetch;
}
export declare function createAuthedFetch({ baseUrl, accessToken, apikey, fetch: fetchImpl }: AuthedFetchOptions): (path: string, init?: RequestInit) => Promise<Response>;
//# sourceMappingURL=client.d.ts.map
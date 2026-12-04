export declare function randomBytes(length: number): Uint8Array;
export declare function base64UrlEncode(bytes: Uint8Array): string;
export declare function base64UrlDecode(value: string): Uint8Array;
export declare function utf8(value: string): Uint8Array;
export declare function sha256(bytes: Uint8Array): Promise<Uint8Array>;
/** Constant-time string comparison for state values and other short secrets. */
export declare function timingSafeEqual(a: string, b: string): boolean;
//# sourceMappingURL=crypto.d.ts.map
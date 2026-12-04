export declare const TRANSACTION_MAX_AGE_SECONDS = 600;
export interface LoginTransaction {
    state: string;
    verifier: string;
    nonce: string;
    returnTo: string;
    createdAt: number;
}
export interface LoginTransactionInput {
    returnTo?: unknown;
    now?: number;
}
export declare function createLoginTransaction({ returnTo, now }?: LoginTransactionInput): Promise<LoginTransaction>;
export declare function serializeTransaction(transaction: LoginTransaction): string;
export declare function parseTransaction(value: string | null | undefined): LoginTransaction | null;
export declare function transactionExpired(transaction: LoginTransaction, now?: number): boolean;
//# sourceMappingURL=transaction.d.ts.map
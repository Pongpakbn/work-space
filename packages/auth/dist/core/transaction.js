// The short-lived login transaction kept in an httpOnly cookie between /auth/login and /auth/callback.
import { createNonce, createState } from './state.js';
import { createPkcePair } from './pkce.js';
import { sanitizeNextPath } from './redirect.js';
export const TRANSACTION_MAX_AGE_SECONDS = 600;
export async function createLoginTransaction({ returnTo, now = Date.now() } = {}) {
    const pkce = await createPkcePair();
    return {
        state: createState(),
        verifier: pkce.verifier,
        nonce: createNonce(),
        returnTo: sanitizeNextPath(returnTo) ?? '/',
        createdAt: now,
    };
}
export function serializeTransaction(transaction) {
    return JSON.stringify(transaction);
}
export function parseTransaction(value) {
    if (!value)
        return null;
    try {
        const parsed = JSON.parse(value);
        if (typeof parsed.state !== 'string' || typeof parsed.verifier !== 'string' || typeof parsed.nonce !== 'string')
            return null;
        if (typeof parsed.createdAt !== 'number' || typeof parsed.returnTo !== 'string')
            return null;
        const returnTo = sanitizeNextPath(parsed.returnTo);
        if (!returnTo)
            return null;
        return { state: parsed.state, verifier: parsed.verifier, nonce: parsed.nonce, returnTo, createdAt: parsed.createdAt };
    }
    catch {
        return null;
    }
}
export function transactionExpired(transaction, now = Date.now()) {
    return now - transaction.createdAt > TRANSACTION_MAX_AGE_SECONDS * 1000 || transaction.createdAt > now + 60_000;
}
//# sourceMappingURL=transaction.js.map
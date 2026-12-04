// State and nonce values: 32 random bytes, base64url, compared in constant time.
import { base64UrlEncode, randomBytes, timingSafeEqual } from './crypto.js';
export function createState() {
    return base64UrlEncode(randomBytes(32));
}
export function createNonce() {
    return base64UrlEncode(randomBytes(32));
}
export function statesMatch(expected, actual) {
    if (!expected || !actual)
        return false;
    return timingSafeEqual(expected, actual);
}
//# sourceMappingURL=state.js.map
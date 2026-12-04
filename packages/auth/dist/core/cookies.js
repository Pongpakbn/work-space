export function cookieNames(secure = true) {
    const prefix = secure ? '__Host-' : '';
    return { access: `${prefix}wds-at`, refresh: `${prefix}wds-rt`, transaction: `${prefix}wds-tx` };
}
export function serializeCookie(name, value, options = {}) {
    const secure = options.secure !== false;
    const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${options.path ?? '/'}`, `Max-Age=${Math.max(0, Math.floor(options.maxAge ?? 0))}`, `SameSite=${options.sameSite ?? 'Lax'}`];
    if (secure)
        parts.push('Secure');
    if (options.maxAge === 0)
        parts.push('HttpOnly');
    else
        parts.push('HttpOnly');
    return parts.join('; ');
}
export function clearCookie(name, options = {}) {
    return serializeCookie(name, '', { ...options, maxAge: 0 });
}
export function parseCookies(header) {
    const result = {};
    for (const part of (header ?? '').split(';')) {
        const index = part.indexOf('=');
        if (index < 0)
            continue;
        const name = part.slice(0, index).trim();
        if (!name)
            continue;
        try {
            result[name] = decodeURIComponent(part.slice(index + 1).trim());
        }
        catch {
            result[name] = part.slice(index + 1).trim();
        }
    }
    return result;
}
export function appendSetCookie(headers, cookie) {
    headers.append('Set-Cookie', cookie);
}
export const AUTH_LANGUAGE_COOKIE = 'wds-auth-lang';
export function parseLang(value) {
    return value === 'en' ? 'en' : 'th';
}
//# sourceMappingURL=cookies.js.map
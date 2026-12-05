// Redirect allow-lists and same-site path validation. This is the open-redirect boundary: every
// decision here is exact, and nothing is ever built from the request Host header.

const SAME_SITE_BASE = 'https://wds.invalid';
const MAX_PATH_LENGTH = 2048;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

export interface RedirectMatchOptions {
  /** Only for a local development allow-list. Production callers leave this false. */
  allowLocalhost?: boolean;
}

function isLocalhost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function protocolAllowed(url: URL, allowLocalhost: boolean): boolean {
  if (url.protocol === 'https:') return true;
  return allowLocalhost && url.protocol === 'http:' && isLocalhost(url.hostname);
}

/**
 * Normalise one redirect URI for comparison: scheme, host (lowercase, punycode) and port, then the
 * path byte-for-byte. Query strings, fragments and userinfo are never valid in a callback URI.
 * Returns null for anything that is not an exact, absolute http(s) URI.
 */
export function normalizeRedirectUri(value: unknown, options: RedirectMatchOptions = {}): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!protocolAllowed(url, options.allowLocalhost === true)) return null;
  if (url.username || url.password) return null;
  if (url.search || url.hash) return null;
  if (!url.pathname.startsWith('/') || url.pathname.startsWith('//') || url.pathname.includes('\\')) return null;
  if (CONTROL_CHARACTERS.test(url.pathname)) return null;
  return `${url.protocol}//${url.host}${url.pathname}`;
}

/** Exact match against the reviewed redirect URIs of one OAuth client. No wildcards, no prefixes. */
export function matchRedirectUri(candidate: unknown, registered: readonly string[], options: RedirectMatchOptions = {}): boolean {
  const normalized = normalizeRedirectUri(candidate, options);
  if (!normalized) return false;
  return registered.some((uri) => normalizeRedirectUri(uri, options) === normalized);
}

/**
 * A post-logout return origin is allowed only when it equals a registered origin exactly.
 * `https://vaultessed.vercel.app.evil.com` and `https://evilvaultessed.vercel.app` both fail.
 */
export function matchReturnOrigin(candidate: unknown, allowedOrigins: readonly string[], options: RedirectMatchOptions = {}): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return false;
  }
  if (!protocolAllowed(url, options.allowLocalhost === true)) return false;
  if (url.username || url.password || url.search || url.hash) return false;
  if (url.pathname !== '/') return false;
  return allowedOrigins.some((origin) => {
    try {
      const registered = new URL(origin);
      return protocolAllowed(registered, options.allowLocalhost === true) && registered.origin === url.origin;
    } catch {
      return false;
    }
  });
}

function decodeRepeatedly(value: string): string | null {
  let current = value;
  for (let i = 0; i < 3; i += 1) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
}

/**
 * `next` and `returnTo` accept only a path on this site. Rejects protocol-relative (`//evil.com`),
 * backslash (`/\evil.com`, `%5c`), absolute URLs, `javascript:`, control characters, encoded
 * dot-segments that normalise to `//`, and anything over 2048 characters.
 */
export function sanitizeNextPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const raw = value.trim();
  if (raw.length === 0 || raw.length > MAX_PATH_LENGTH) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  if (raw.includes('\\') || CONTROL_CHARACTERS.test(raw)) return null;

  let url: URL;
  try {
    url = new URL(raw, SAME_SITE_BASE);
  } catch {
    return null;
  }
  if (url.origin !== SAME_SITE_BASE) return null;
  if (url.username || url.password) return null;

  const path = url.pathname;
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || CONTROL_CHARACTERS.test(path)) return null;

  const decoded = decodeRepeatedly(path);
  if (decoded === null) return null;
  if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\') || CONTROL_CHARACTERS.test(decoded)) return null;

  // A path never carries a scheme; this catches `/%6aavascript:` style tricks after decoding.
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(decoded)) return null;

  return `${path}${url.search}${url.hash}`;
}

/** Same-origin check for state-changing requests (logout, token). */
export function isSameOrigin(requestUrl: string, origin: string | null, expectedOrigin: string): boolean {
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(expectedOrigin).origin && new URL(requestUrl).origin === new URL(expectedOrigin).origin;
  } catch {
    return false;
  }
}

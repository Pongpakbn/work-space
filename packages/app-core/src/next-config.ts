export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export interface NextHeaderRule {
  source: string;
  headers: SecurityHeaderEntry[];
}

export interface NextConfigLike {
  poweredByHeader?: boolean;
  headers?: () => Promise<NextHeaderRule[]> | NextHeaderRule[];
  [key: string]: unknown;
}

export interface WdsConfigOptions {
  /** Override the default Content-Security-Policy header value. */
  csp?: string;
  /** Emit Content-Security-Policy-Report-Only instead of enforcing Content-Security-Policy. */
  cspReportOnly?: boolean;
  /** Override Strict-Transport-Security header value. */
  hsts?: string;
  /** Override Referrer-Policy header value. */
  referrerPolicy?: string;
  /** Override Permissions-Policy header value. */
  permissionsPolicy?: string;
  /** Route pattern to attach security headers to (default: '/(.*)'). */
  source?: string;
}

export const DEFAULT_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self' https:",
].join('; ');

export const DEFAULT_HSTS = 'max-age=63072000; includeSubDomains; preload';
export const DEFAULT_REFERRER_POLICY = 'strict-origin-when-cross-origin';
export const DEFAULT_PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=(), interest-cohort=()';

export function buildSecurityHeaders(options: WdsConfigOptions = {}): SecurityHeaderEntry[] {
  const cspKey = options.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
  return [
    { key: cspKey, value: options.csp ?? DEFAULT_CSP },
    { key: 'Strict-Transport-Security', value: options.hsts ?? DEFAULT_HSTS },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: options.referrerPolicy ?? DEFAULT_REFERRER_POLICY },
    { key: 'Permissions-Policy', value: options.permissionsPolicy ?? DEFAULT_PERMISSIONS_POLICY },
  ];
}

export function withWdsConfig<T extends NextConfigLike>(
  nextConfig: T = {} as T,
  options: WdsConfigOptions = {},
): T & { poweredByHeader: boolean; headers: () => Promise<NextHeaderRule[]> } {
  const existingHeaders = nextConfig.headers;
  const securityRule: NextHeaderRule = {
    source: options.source ?? '/(.*)',
    headers: buildSecurityHeaders(options),
  };

  return {
    poweredByHeader: false,
    ...nextConfig,
    async headers() {
      const prior = existingHeaders ? await existingHeaders() : [];
      return [...prior, securityRule];
    },
  };
}

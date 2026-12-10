import {
  AppError,
  fail,
  isAppError,
  ok,
  parseWithSchema,
  type SafeParseSchema,
} from './errors.js';
import { createLogger, type Logger } from './logger.js';

export type ApiAuthOption<TSession> =
  | ((request: Request) => Promise<TSession | null | undefined> | TSession | null | undefined)
  | {
      getSession: (request: Request) => Promise<TSession | null | undefined> | TSession | null | undefined;
      required?: boolean;
      authorize?: (session: TSession, request: Request) => Promise<boolean> | boolean;
    };

export interface DeprecationOptions {
  /** RFC 9745 Deprecation header: Date/ISO timestamp formatted as `@<unix>`, or boolean `true`. */
  deprecatedAt?: Date | string | boolean;
  /** RFC 8594 Sunset header: Date/ISO timestamp formatted as HTTP-date. */
  sunset?: Date | string;
  /** Optional successor URI emitted in `Link: <url>; rel="successor-version"`. */
  successorUrl?: string;
  linkRel?: string;
}

export interface StoredIdempotentResponse {
  status: number;
  body: string;
  headers?: Record<string, string>;
}

export interface IdempotencyStore {
  get(key: string): Promise<StoredIdempotentResponse | null> | StoredIdempotentResponse | null;
  set(key: string, response: StoredIdempotentResponse, ttlSeconds?: number): Promise<void> | void;
}

export interface IdempotencyOptions {
  required?: boolean;
  headerName?: string;
  ttlSeconds?: number;
  store?: IdempotencyStore;
}

export interface ApiRouteContext<TInput, TSession, TRouteContext = unknown> {
  request: Request;
  input: TInput;
  session: TSession;
  requestId: string;
  logger: Logger;
  routeContext?: TRouteContext;
}

export interface CreateApiRouteOptions<TInput, TOutput, TSession = null, TRouteContext = unknown> {
  name?: string;
  version?: string | number;
  deprecation?: DeprecationOptions;
  idempotency?: IdempotencyOptions;
  auth?: ApiAuthOption<TSession>;
  input?: SafeParseSchema<TInput>;
  extractInput?: (request: Request) => Promise<unknown> | unknown;
  logger?: Logger;
  generateRequestId?: () => string;
  handler: (
    ctx: ApiRouteContext<TInput, TSession, TRouteContext>,
  ) => Promise<TOutput | Response> | TOutput | Response;
}

export function createMemoryIdempotencyStore(): IdempotencyStore {
  const entries = new Map<string, { value: StoredIdempotentResponse; expiresAt: number | null }>();
  return {
    get(key) {
      const hit = entries.get(key);
      if (!hit) return null;
      if (hit.expiresAt !== null && Date.now() > hit.expiresAt) {
        entries.delete(key);
        return null;
      }
      return hit.value;
    },
    set(key, response, ttlSeconds) {
      const expiresAt = typeof ttlSeconds === 'number' && ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null;
      entries.set(key, { value: response, expiresAt });
    },
  };
}

function applyStandardHeaders(
  headers: Headers,
  requestId: string,
  version?: string | number,
  deprecation?: DeprecationOptions,
): void {
  headers.set('X-Request-Id', requestId);
  if (version !== undefined) {
    headers.set('X-API-Version', String(version));
  }
  if (deprecation) {
    if (deprecation.deprecatedAt === true) {
      headers.set('Deprecation', 'true');
    } else if (deprecation.deprecatedAt instanceof Date || typeof deprecation.deprecatedAt === 'string') {
      const date = deprecation.deprecatedAt instanceof Date ? deprecation.deprecatedAt : new Date(deprecation.deprecatedAt);
      if (!Number.isNaN(date.getTime())) {
        headers.set('Deprecation', `@${Math.floor(date.getTime() / 1000)}`);
      }
    }
    if (deprecation.sunset) {
      const sunsetDate = deprecation.sunset instanceof Date ? deprecation.sunset : new Date(deprecation.sunset);
      if (!Number.isNaN(sunsetDate.getTime())) {
        headers.set('Sunset', sunsetDate.toUTCString());
      }
    }
    if (deprecation.successorUrl) {
      const rel = deprecation.linkRel ?? 'successor-version';
      headers.append('Link', `<${deprecation.successorUrl}>; rel="${rel}"`);
    }
  }
}

async function defaultExtractInput(request: Request): Promise<unknown> {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    const url = new URL(request.url);
    const out: Record<string, string | string[]> = {};
    for (const [key, value] of url.searchParams.entries()) {
      const existing = out[key];
      if (existing === undefined) out[key] = value;
      else if (Array.isArray(existing)) existing.push(value);
      else out[key] = [existing, value];
    }
    return out;
  }

  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError('validation_error', 'Request body must be valid JSON');
  }
}

export function createApiRoute<TInput = unknown, TOutput = unknown, TSession = null, TRouteContext = unknown>(
  options: CreateApiRouteOptions<TInput, TOutput, TSession, TRouteContext>,
): (request: Request, routeContext?: TRouteContext) => Promise<Response> {
  const baseLogger = options.logger ?? createLogger({ service: options.name ?? 'api' });
  const makeRequestId = options.generateRequestId ?? (() => crypto.randomUUID());

  return async function apiRouteHandler(request: Request, routeContext?: TRouteContext): Promise<Response> {
    const incomingId = request.headers.get('x-request-id')?.trim();
    const requestId = incomingId && incomingId.length <= 128 ? incomingId : makeRequestId();
    const stopTimer = baseLogger.startTimer();
    const logger = baseLogger.child({
      requestId,
      method: request.method,
      ...(options.version !== undefined ? { apiVersion: String(options.version) } : {}),
    });

    try {
      // 1. Optional Idempotency-Key check
      let idempotencyKey: string | null = null;
      if (options.idempotency) {
        const headerName = options.idempotency.headerName ?? 'Idempotency-Key';
        const rawKey = request.headers.get(headerName)?.trim() ?? '';
        if (!rawKey && options.idempotency.required) {
          throw new AppError('validation_error', `Missing required ${headerName} header`);
        }
        if (rawKey) {
          if (rawKey.length > 255) {
            throw new AppError('validation_error', `${headerName} header exceeds maximum length`);
          }
          idempotencyKey = `${request.method.toUpperCase()}:${new URL(request.url).pathname}:${rawKey}`;
          if (options.idempotency.store) {
            const cached = await options.idempotency.store.get(idempotencyKey);
            if (cached) {
              const headers = new Headers(cached.headers);
              if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8');
              headers.set('Idempotency-Replayed', 'true');
              applyStandardHeaders(headers, requestId, options.version, options.deprecation);
              return new Response(cached.body, { status: cached.status, headers });
            }
          }
        }
      }

      // 2. Optional Authentication & Authorization
      let session = null as TSession;
      if (options.auth) {
        const authConfig =
          typeof options.auth === 'function' ? { getSession: options.auth, required: true } : options.auth;
        const resolved = await authConfig.getSession(request);
        if ((resolved === null || resolved === undefined) && authConfig.required !== false) {
          throw new AppError('unauthorized', 'Authentication required');
        }
        if (resolved !== null && resolved !== undefined && authConfig.authorize) {
          const allowed = await authConfig.authorize(resolved, request);
          if (!allowed) {
            throw new AppError('forbidden', 'You do not have permission to access this resource');
          }
        }
        session = (resolved ?? null) as TSession;
      }

      // 3. Optional Input Validation
      let parsedInput = undefined as TInput;
      if (options.input) {
        const raw = options.extractInput ? await options.extractInput(request) : await defaultExtractInput(request);
        parsedInput = parseWithSchema(options.input, raw);
      }

      // 4. Execute Handler
      const result = await options.handler({
        request,
        input: parsedInput,
        session,
        requestId,
        logger,
        routeContext,
      });

      if (result instanceof Response) {
        const headers = new Headers(result.headers);
        applyStandardHeaders(headers, requestId, options.version, options.deprecation);
        const bodyText = await result.text();
        if (idempotencyKey && options.idempotency?.store && result.status < 500) {
          const serializedHeaders: Record<string, string> = {};
          headers.forEach((value, key) => {
            serializedHeaders[key] = value;
          });
          await options.idempotency.store.set(
            idempotencyKey,
            {
              status: result.status,
              body: bodyText,
              headers: serializedHeaders,
            },
            options.idempotency.ttlSeconds,
          );
        }
        return new Response(bodyText, { status: result.status, headers });
      }

      const payload = JSON.stringify(ok(result, requestId));
      const headers = new Headers({
        'content-type': 'application/json; charset=utf-8',
      });
      applyStandardHeaders(headers, requestId, options.version, options.deprecation);

      if (idempotencyKey && options.idempotency?.store) {
        await options.idempotency.store.set(
          idempotencyKey,
          { status: 200, body: payload, headers: { 'content-type': 'application/json; charset=utf-8' } },
          options.idempotency.ttlSeconds,
        );
      }

      return new Response(payload, { status: 200, headers });
    } catch (error) {
      const durationMs = stopTimer();
      const appErr = isAppError(error) ? error : new AppError('internal_error', 'Internal server error');

      if (isAppError(error)) {
        logger.warn('API route returned application error', {
          code: error.code,
          status: error.status,
          durationMs,
          errorMessage: error.message,
        });
      } else {
        logger.error('API route failed with unexpected error', {
          code: 'internal_error',
          status: 500,
          durationMs,
          error,
        });
      }

      const headers = new Headers({
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      });
      applyStandardHeaders(headers, requestId, options.version, options.deprecation);

      return new Response(JSON.stringify(fail(appErr, requestId)), {
        status: appErr.status,
        headers,
      });
    }
  };
}

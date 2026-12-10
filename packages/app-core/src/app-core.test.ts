import { describe, it, expect, vi } from 'vitest';
import {
  AppError,
  ERROR_HTTP_STATUS,
  EnvValidationError,
  createApiRoute,
  createEnv,
  createHealthHandler,
  createLogger,
  createMemoryIdempotencyStore,
  createSafeAction,
  fail,
  httpStatusForCode,
  isAppError,
  ok,
  toAppError,
  withWdsConfig,
  type LogRecord,
  type SafeParseSchema,
} from './index.js';

const nameSchema: SafeParseSchema<{ name: string }> = {
  safeParse(raw: unknown) {
    if (
      typeof raw === 'object' &&
      raw !== null &&
      'name' in raw &&
      typeof (raw as { name: unknown }).name === 'string' &&
      (raw as { name: string }).name.trim().length >= 2
    ) {
      return { success: true, data: { name: (raw as { name: string }).name.trim() } };
    }
    return {
      success: false,
      error: {
        message: 'Name is required',
        issues: [{ path: ['name'], message: 'Must be at least 2 characters' }],
      },
    };
  },
};

function createTestLogger() {
  const records: LogRecord[] = [];
  const lines: string[] = [];
  const logger = createLogger({
    service: 'test-service',
    level: 'debug',
    sink(line, record) {
      lines.push(line);
      records.push(record);
    },
    now: () => new Date('2026-12-10T00:00:00.000Z'),
  });
  return { logger, records, lines };
}

describe('AppError and result envelopes', () => {
  it('maps every snake_case AppErrorCode to its HTTP status', () => {
    expect(ERROR_HTTP_STATUS).toEqual({
      unauthorized: 401,
      forbidden: 403,
      validation_error: 400,
      not_found: 404,
      conflict: 409,
      rate_limited: 429,
      service_unavailable: 503,
      internal_error: 500,
    });
    expect(httpStatusForCode('conflict')).toBe(409);

    const err = new AppError('not_found', 'Item missing', { details: { id: '42' } });
    expect(isAppError(err)).toBe(true);
    expect(err.status).toBe(404);
    expect(err.toJSON('req-1')).toEqual({
      code: 'not_found',
      message: 'Item missing',
      details: { id: '42' },
      requestId: 'req-1',
    });
  });

  it('builds ok() and fail() envelopes safely', () => {
    expect(ok({ id: 1 }, 'req-2')).toEqual({ ok: true, data: { id: 1 }, requestId: 'req-2' });
    expect(fail(new AppError('forbidden', 'Denied'), 'req-3')).toEqual({
      ok: false,
      error: { code: 'forbidden', message: 'Denied', requestId: 'req-3' },
      requestId: 'req-3',
    });
    const wrapped = toAppError(new Error('db crashed'));
    expect(wrapped.code).toBe('internal_error');
    expect(wrapped.status).toBe(500);
    expect(fail(new Error('sensitive sql')).error.message).toBe('Internal server error');
  });
});

describe('createLogger', () => {
  it('emits structured JSON with requestId, durationMs, and automatic secret redaction', () => {
    const { logger, records, lines } = createTestLogger();
    const child = logger.child({ requestId: 'req-abc' });
    const stop = child.startTimer();
    const circular: Record<string, unknown> = { ok: true };
    circular.self = circular;

    child.info('Request completed', {
      durationMs: stop(),
      password: 'plain-password',
      access_token: 'tok-123',
      nested: {
        clientSecret: 'sec-456',
        cookie: 'session=xyz',
        Authorization: 'Bearer abc',
        apiKey: 'key-789',
        safeField: 'visible',
      },
      circular,
    });

    expect(records).toHaveLength(1);
    const parsed = JSON.parse(lines[0]!);
    expect(parsed.timestamp).toBe('2026-12-10T00:00:00.000Z');
    expect(parsed.service).toBe('test-service');
    expect(parsed.requestId).toBe('req-abc');
    expect(typeof parsed.durationMs).toBe('number');
    expect(parsed.password).toBe('[REDACTED]');
    expect(parsed.access_token).toBe('[REDACTED]');
    expect(parsed.nested).toEqual({
      clientSecret: '[REDACTED]',
      cookie: '[REDACTED]',
      Authorization: '[REDACTED]',
      apiKey: '[REDACTED]',
      safeField: 'visible',
    });
    expect(parsed.circular).toEqual({ ok: true, self: '[Circular]' });
  });

  it('respects minimum log level', () => {
    const records: LogRecord[] = [];
    const logger = createLogger({
      service: 'svc',
      level: 'warn',
      sink: (_, rec) => records.push(rec),
    });
    logger.debug('skip');
    logger.info('skip');
    logger.warn('keep');
    expect(records).toHaveLength(1);
    expect(records[0]?.level).toBe('warn');
  });
});

describe('createSafeAction', () => {
  it('runs auth, validates input, and returns ok envelope with requestId', async () => {
    const { logger } = createTestLogger();
    const action = createSafeAction({
      name: 'create-item',
      logger,
      generateRequestId: () => 'req-action-1',
      auth: async () => ({ userId: 'u-1', role: 'admin' }),
      input: nameSchema,
      async handler({ input, session, requestId }) {
        return { created: input.name, by: session.userId, requestId };
      },
    });

    const result = await action({ name: '  Desk  ' });
    expect(result).toEqual({
      ok: true,
      data: { created: 'Desk', by: 'u-1', requestId: 'req-action-1' },
      requestId: 'req-action-1',
    });
  });

  it('returns unauthorized when session is missing and forbidden when authorize fails', async () => {
    const { logger, records } = createTestLogger();
    const unauth = createSafeAction({
      logger,
      generateRequestId: () => 'req-unauth',
      auth: async () => null,
      handler: () => 'never',
    });
    const res1 = await unauth();
    expect(res1.ok).toBe(false);
    if (!res1.ok) expect(res1.error.code).toBe('unauthorized');

    const forbid = createSafeAction({
      logger,
      generateRequestId: () => 'req-forbid',
      auth: {
        getSession: async () => ({ role: 'viewer' }),
        authorize: (s) => s.role === 'admin',
      },
      handler: () => 'never',
    });
    const res2 = await forbid();
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect(res2.error.code).toBe('forbidden');
    expect(records.length).toBe(2);
  });

  it('returns validation_error on bad input and internal_error on unexpected throws', async () => {
    const { logger, records } = createTestLogger();
    const action = createSafeAction({
      logger,
      generateRequestId: () => 'req-val',
      input: nameSchema,
      handler() {
        throw new Error('database credentials leaked');
      },
    });

    const badInput = await action({ name: 'x' });
    expect(badInput.ok).toBe(false);
    if (!badInput.ok) {
      expect(badInput.error.code).toBe('validation_error');
      expect(badInput.error.details).toEqual({
        issues: [{ path: 'name', message: 'Must be at least 2 characters' }],
      });
    }

    const crashed = await action({ name: 'Valid Name' });
    expect(crashed.ok).toBe(false);
    if (!crashed.ok) {
      expect(crashed.error.code).toBe('internal_error');
      expect(crashed.error.message).toBe('Internal server error');
    }
    expect(records.some((r) => r.level === 'error' && r.requestId === 'req-val')).toBe(true);
  });
});

describe('createApiRoute', () => {
  it('validates JSON body, attaches X-Request-Id, X-API-Version, and RFC 8594/9745 deprecation headers', async () => {
    const { logger } = createTestLogger();
    const handler = createApiRoute({
      name: 'orders-v1',
      version: 'v1',
      logger,
      generateRequestId: () => 'req-api-1',
      deprecation: {
        deprecatedAt: '2026-06-01T00:00:00.000Z',
        sunset: '2026-12-31T23:59:59.000Z',
        successorUrl: 'https://app.example.com/api/v2/orders',
      },
      auth: async (req) => (req.headers.get('x-user') ? { id: req.headers.get('x-user')! } : null),
      input: nameSchema,
      async handler({ input, session }) {
        return { orderName: input.name, ownerId: session.id };
      },
    });

    const req = new Request('https://app.example.com/api/v1/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-user': 'u-99' },
      body: JSON.stringify({ name: 'Invoice A' }),
    });
    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-request-id')).toBe('req-api-1');
    expect(res.headers.get('x-api-version')).toBe('v1');
    expect(res.headers.get('deprecation')).toBe(`@${Math.floor(Date.parse('2026-06-01T00:00:00.000Z') / 1000)}`);
    expect(res.headers.get('sunset')).toBe(new Date('2026-12-31T23:59:59.000Z').toUTCString());
    expect(res.headers.get('link')).toBe('<https://app.example.com/api/v2/orders>; rel="successor-version"');

    const json = await res.json();
    expect(json).toEqual({
      ok: true,
      data: { orderName: 'Invoice A', ownerId: 'u-99' },
      requestId: 'req-api-1',
    });
  });

  it('enforces Idempotency-Key requirement and replays cached responses', async () => {
    const { logger } = createTestLogger();
    const store = createMemoryIdempotencyStore();
    const spy = vi.fn(async ({ input }: { input: { name: string } }) => ({
      name: input.name,
      calls: spy.mock.calls.length,
    }));

    const handler = createApiRoute({
      version: 'v1',
      logger,
      input: nameSchema,
      idempotency: { required: true, store, ttlSeconds: 60 },
      handler: ({ input }) => spy({ input }),
    });

    const missingKeyRes = await handler(
      new Request('https://app.example.com/api/v1/orders', {
        method: 'POST',
        body: JSON.stringify({ name: 'Order 1' }),
      }),
    );
    expect(missingKeyRes.status).toBe(400);

    const firstRes = await handler(
      new Request('https://app.example.com/api/v1/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': 'idem-1', 'x-request-id': 'req-first' },
        body: JSON.stringify({ name: 'Order 1' }),
      }),
    );
    expect(firstRes.status).toBe(200);
    expect(firstRes.headers.get('idempotency-replayed')).toBeNull();
    const firstBody = await firstRes.json();

    const replayRes = await handler(
      new Request('https://app.example.com/api/v1/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': 'idem-1', 'x-request-id': 'req-second' },
        body: JSON.stringify({ name: 'Order 1' }),
      }),
    );
    expect(replayRes.status).toBe(200);
    expect(replayRes.headers.get('idempotency-replayed')).toBe('true');
    expect(replayRes.headers.get('x-request-id')).toBe('req-second');
    expect(await replayRes.json()).toEqual(firstBody);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('maps AppError and invalid JSON to HTTP status JSON envelopes', async () => {
    const { logger } = createTestLogger();
    const handler = createApiRoute({
      logger,
      input: nameSchema,
      handler() {
        throw new AppError('conflict', 'Duplicate order');
      },
    });

    const badJson = await handler(
      new Request('https://app.example.com/api/v1/orders', {
        method: 'POST',
        body: '{not-json',
      }),
    );
    expect(badJson.status).toBe(400);
    expect((await badJson.json()).error.code).toBe('validation_error');

    const conflict = await handler(
      new Request('https://app.example.com/api/v1/orders', {
        method: 'POST',
        body: JSON.stringify({ name: 'Order 2' }),
      }),
    );
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error.code).toBe('conflict');
  });
});

describe('createHealthHandler', () => {
  it('returns 200 when all checks pass and 503 when any check fails', async () => {
    const healthy = createHealthHandler({
      service: 'billing-app',
      version: '1.2.3',
      checks: {
        db: async () => true,
        cache: () => ({ ok: true, message: 'connected' }),
      },
    });

    const okRes = await healthy();
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('cache-control')).toBe('no-store');
    const okJson = await okRes.json();
    expect(okJson.status).toBe('ok');
    expect(okJson.service).toBe('billing-app');
    expect(okJson.version).toBe('1.2.3');
    expect(okJson.checks.db.status).toBe('ok');
    expect(okJson.checks.cache.message).toBe('connected');

    const degraded = createHealthHandler({
      service: 'billing-app',
      checks: {
        db: async () => {
          throw new Error('connection refused');
        },
        cache: () => true,
      },
    });

    const errRes = await degraded();
    expect(errRes.status).toBe(503);
    const errJson = await errRes.json();
    expect(errJson.status).toBe('degraded');
    expect(errJson.checks.db.status).toBe('error');
    expect(errJson.checks.db.message).toBe('connection refused');
  });
});

describe('createEnv', () => {
  it('validates declarative specs with defaults and throws a clear missing/invalid report', () => {
    const env = createEnv(
      {
        NODE_ENV: { enum: ['development', 'test', 'production'] as const, default: 'development' },
        PORT: { parse: (v) => Number(v), default: 3000 },
        APP_URL: { required: true, validate: (v) => String(v).startsWith('https://') || 'must use https' },
      },
      { APP_URL: 'https://demo.example.com', PORT: '8080' },
    );
    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 8080,
      APP_URL: 'https://demo.example.com',
    });

    let caught: unknown;
    try {
      createEnv(
        {
          REQUIRED_SECRET: { required: true },
          PORT: { parse: (v) => Number(v) },
          NODE_ENV: { enum: ['development', 'production'] as const },
        },
        { PORT: 'not-a-number', NODE_ENV: 'staging' },
      );
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(EnvValidationError);
    const err = caught as EnvValidationError;
    expect(err.missing).toEqual(['REQUIRED_SECRET']);
    expect(err.invalid.map((i) => i.key)).toEqual(['PORT', 'NODE_ENV']);
    expect(err.message).toContain('REQUIRED_SECRET');
    expect(err.message).toContain('PORT');
  });

  it('also supports Zod-compatible safeParse schemas', () => {
    const schema: SafeParseSchema<{ API_KEY: string }> = {
      safeParse(src: unknown) {
        const record = src as Record<string, string | undefined>;
        if (record.API_KEY && record.API_KEY.length >= 4) {
          return { success: true, data: { API_KEY: record.API_KEY } };
        }
        return {
          success: false,
          error: { issues: [{ path: ['API_KEY'], message: 'Too short' }] },
        };
      },
    };
    expect(createEnv(schema, { API_KEY: 'abcd' })).toEqual({ API_KEY: 'abcd' });
    expect(() => createEnv(schema, {})).toThrow(EnvValidationError);
  });
});

describe('withWdsConfig', () => {
  it('merges standard security headers while preserving existing headers', async () => {
    const wrapped = withWdsConfig(
      {
        reactStrictMode: true,
        async headers() {
          return [{ source: '/custom', headers: [{ key: 'X-Custom', value: '1' }] }];
        },
      },
      { cspReportOnly: true },
    );

    expect(wrapped.reactStrictMode).toBe(true);
    expect(wrapped.poweredByHeader).toBe(false);
    const rules = await wrapped.headers!();
    expect(rules).toHaveLength(2);
    expect(rules[0]?.source).toBe('/custom');
    const securityKeys = rules[1]!.headers.map((h) => h.key);
    expect(securityKeys).toEqual([
      'Content-Security-Policy-Report-Only',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'Referrer-Policy',
      'Permissions-Policy',
    ]);
  });
});

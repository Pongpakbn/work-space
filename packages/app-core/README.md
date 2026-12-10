# @pongpakbn/app-core

Shared application runtime primitives for Workspace Next.js and Node.js applications. Zero external runtime dependencies; works with Zod v3/v4 or any `{ safeParse }` schema.

## Exports

- **Errors and Envelopes** (`@pongpakbn/app-core/errors`): `AppError`, `AppErrorCode` (`snake_case`), `ERROR_HTTP_STATUS`, `ok(data)`, `fail(error)`, `parseWithSchema(schema, input)`.
- **Server Actions** (`@pongpakbn/app-core/action`): `createSafeAction({ auth, input, handler })` returning `{ ok, data | error, requestId }` with structured error logging.
- **Versioned HTTP APIs** (`@pongpakbn/app-core/api`): `createApiRoute({ auth, input, version, deprecation, idempotency, handler })` with `X-Request-Id`, `X-API-Version`, RFC 8594/9745 `Deprecation`/`Sunset`/`Link` headers, and `Idempotency-Key` support.
- **Health Endpoint** (`@pongpakbn/app-core/health`): `createHealthHandler({ service, version, checks })` returning `200` (`ok`) or `503` (`degraded`) JSON.
- **Environment Validation** (`@pongpakbn/app-core/env`): `createEnv(schema, source)` failing fast with missing/invalid key diagnostics.
- **Structured Logging** (`@pongpakbn/app-core/logger`): `createLogger({ service })` emitting single-line JSON with `requestId`, `durationMs`, and automatic redaction of `password`, `token`, `secret`, `cookie`, `authorization`, and `apiKey` keys.
- **Next.js Security Config** (`@pongpakbn/app-core/next-config`): `withWdsConfig(nextConfig, options)` attaching `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`.

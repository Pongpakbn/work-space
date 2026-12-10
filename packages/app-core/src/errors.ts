export type AppErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'validation_error'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'service_unavailable'
  | 'internal_error';

export const ERROR_HTTP_STATUS: Readonly<Record<AppErrorCode, number>> = Object.freeze({
  unauthorized: 401,
  forbidden: 403,
  validation_error: 400,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  service_unavailable: 503,
  internal_error: 500,
});

export interface AppErrorOptions {
  details?: Record<string, unknown>;
  cause?: unknown;
  status?: number;
}

export interface ErrorPayload {
  code: AppErrorCode;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

export interface OkEnvelope<T> {
  ok: true;
  data: T;
  requestId?: string;
}

export interface FailEnvelope {
  ok: false;
  error: ErrorPayload;
  requestId?: string;
}

export type ResultEnvelope<T> = OkEnvelope<T> | FailEnvelope;

export interface SafeParseIssue {
  path?: ReadonlyArray<PropertyKey>;
  message?: string;
  code?: string;
}

export type SafeParseResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      error: {
        issues?: ReadonlyArray<SafeParseIssue>;
        message?: string;
      };
    };

/** Duck-typed schema contract compatible with Zod v3, Zod v4, and custom validators. */
export interface SafeParseSchema<T = unknown> {
  safeParse(input: unknown): SafeParseResult<T>;
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly details?: Record<string, unknown>;

  constructor(code: AppErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.code = code;
    this.status = options.status ?? ERROR_HTTP_STATUS[code];
    this.details = options.details;
  }

  toJSON(requestId?: string): ErrorPayload {
    return {
      code: this.code,
      message: this.message,
      ...(this.details !== undefined ? { details: this.details } : {}),
      ...(requestId !== undefined ? { requestId } : {}),
    };
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export function httpStatusForCode(code: AppErrorCode): number {
  return ERROR_HTTP_STATUS[code];
}

export function toAppError(error: unknown, fallbackMessage = 'Internal server error'): AppError {
  if (isAppError(error)) return error;
  return new AppError('internal_error', fallbackMessage, { cause: error });
}

export function ok<T>(data: T, requestId?: string): OkEnvelope<T> {
  return requestId !== undefined ? { ok: true, data, requestId } : { ok: true, data };
}

export function fail(error: AppError | ErrorPayload | unknown, requestId?: string): FailEnvelope {
  let payload: ErrorPayload;
  if (isAppError(error)) {
    payload = error.toJSON(requestId);
  } else if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof (error as ErrorPayload).code === 'string' &&
    typeof (error as ErrorPayload).message === 'string' &&
    (error as ErrorPayload).code in ERROR_HTTP_STATUS
  ) {
    const raw = error as ErrorPayload;
    payload = {
      code: raw.code,
      message: raw.message,
      ...(raw.details !== undefined ? { details: raw.details } : {}),
      ...(requestId !== undefined ? { requestId } : raw.requestId !== undefined ? { requestId: raw.requestId } : {}),
    };
  } else {
    payload = toAppError(error).toJSON(requestId);
  }

  return requestId !== undefined ? { ok: false, error: payload, requestId } : { ok: false, error: payload };
}

export function parseWithSchema<T>(schema: SafeParseSchema<T>, rawInput: unknown): T {
  const parsed = schema.safeParse(rawInput);
  if (parsed.success) return parsed.data;

  const issues = (parsed.error.issues ?? []).map((issue) => ({
    path: (issue.path ?? []).map((segment) => String(segment)).join('.'),
    message: issue.message ?? 'Invalid value',
    ...(issue.code ? { code: issue.code } : {}),
  }));

  throw new AppError('validation_error', parsed.error.message || 'Validation failed', {
    details: { issues },
  });
}

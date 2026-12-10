export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export const DEFAULT_REDACTED_KEYS: readonly string[] = Object.freeze([
  'password',
  'token',
  'secret',
  'cookie',
  'authorization',
  'apikey',
]);

export interface LogRecord {
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  requestId?: string;
  durationMs?: number;
  [key: string]: unknown;
}

export interface LoggerOptions {
  service: string;
  level?: LogLevel;
  bindings?: Record<string, unknown>;
  redactKeys?: readonly string[];
  sink?: (line: string, record: LogRecord) => void;
  now?: () => Date;
}

export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
  startTimer(): () => number;
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[-_\s]/g, '');
}

function shouldRedactKey(key: string, normalizedTargets: readonly string[]): boolean {
  const normalized = normalizeKey(key);
  return normalizedTargets.some((target) => normalized.includes(target));
}

export function redactValue(
  value: unknown,
  normalizedTargets: readonly string[] = DEFAULT_REDACTED_KEYS,
  seen = new WeakSet<object>(),
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
    };
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, normalizedTargets, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (shouldRedactKey(k, normalizedTargets)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redactValue(v, normalizedTargets, seen);
    }
  }
  return out;
}

function defaultSink(line: string, record: LogRecord): void {
  if (record.level === 'error') console.error(line);
  else if (record.level === 'warn') console.warn(line);
  else console.log(line);
}

export function createLogger(options: LoggerOptions): Logger {
  const minLevel = options.level ?? 'info';
  const sink = options.sink ?? defaultSink;
  const now = options.now ?? (() => new Date());
  const baseBindings = options.bindings ?? {};
  const normalizedTargets = (options.redactKeys ?? DEFAULT_REDACTED_KEYS).map(normalizeKey);

  function emit(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[minLevel]) return;
    const merged: Record<string, unknown> = {
      ...baseBindings,
      ...(context ?? {}),
    };
    const sanitized = redactValue(merged, normalizedTargets) as Record<string, unknown>;
    const record: LogRecord = {
      timestamp: now().toISOString(),
      level,
      service: options.service,
      message,
      ...sanitized,
    };
    sink(JSON.stringify(record), record);
  }

  return {
    debug: (message, context) => emit('debug', message, context),
    info: (message, context) => emit('info', message, context),
    warn: (message, context) => emit('warn', message, context),
    error: (message, context) => emit('error', message, context),
    child: (bindings) =>
      createLogger({
        ...options,
        bindings: { ...baseBindings, ...bindings },
      }),
    startTimer: () => {
      const start = performance.now();
      return () => Math.round((performance.now() - start) * 100) / 100;
    },
  };
}

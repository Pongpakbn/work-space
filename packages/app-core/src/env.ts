import type { SafeParseSchema } from './errors.js';

export interface EnvFieldSpec<T = string> {
  required?: boolean;
  default?: T;
  enum?: readonly T[];
  parse?: (raw: string) => T;
  validate?: (value: T) => boolean | string;
}

export type EnvSchemaSpec = Record<string, EnvFieldSpec<unknown>>;

export type InferEnv<S extends EnvSchemaSpec> = {
  [K in keyof S]: S[K] extends EnvFieldSpec<infer T> ? T : string;
};

export interface EnvValidationIssue {
  key: string;
  reason: string;
}

export class EnvValidationError extends Error {
  readonly missing: readonly string[];
  readonly invalid: readonly EnvValidationIssue[];

  constructor(missing: readonly string[], invalid: readonly EnvValidationIssue[]) {
    const parts: string[] = [];
    if (missing.length > 0) parts.push(`Missing environment variables: ${missing.join(', ')}`);
    if (invalid.length > 0) {
      parts.push(
        `Invalid environment variables: ${invalid.map((i) => `${i.key} (${i.reason})`).join(', ')}`,
      );
    }
    super(`Environment configuration error. ${parts.join('. ')}`);
    this.name = 'EnvValidationError';
    this.missing = Object.freeze([...missing]);
    this.invalid = Object.freeze([...invalid]);
  }
}

function isSafeParseSchema(schema: unknown): schema is SafeParseSchema<Record<string, unknown>> {
  return typeof schema === 'object' && schema !== null && typeof (schema as SafeParseSchema).safeParse === 'function';
}

export function createEnv<T extends Record<string, unknown>>(
  schema: SafeParseSchema<T>,
  source?: Record<string, string | undefined>,
): Readonly<T>;
export function createEnv<S extends EnvSchemaSpec>(
  schema: S,
  source?: Record<string, string | undefined>,
): Readonly<InferEnv<S>>;
export function createEnv(
  schema: SafeParseSchema<Record<string, unknown>> | EnvSchemaSpec,
  source: Record<string, string | undefined> = process.env,
): Readonly<Record<string, unknown>> {
  if (isSafeParseSchema(schema)) {
    const result = schema.safeParse(source);
    if (result.success) return Object.freeze({ ...result.data });

    const missing: string[] = [];
    const invalid: EnvValidationIssue[] = [];
    for (const issue of result.error.issues ?? []) {
      const key = (issue.path ?? []).map((p) => String(p)).join('.') || 'ENV';
      const rawValue = source[key];
      if (rawValue === undefined || rawValue === '') {
        missing.push(key);
      } else {
        invalid.push({ key, reason: issue.message ?? 'invalid value' });
      }
    }
    if (missing.length === 0 && invalid.length === 0) {
      invalid.push({ key: 'ENV', reason: result.error.message ?? 'validation failed' });
    }
    throw new EnvValidationError(missing, invalid);
  }

  const missing: string[] = [];
  const invalid: EnvValidationIssue[] = [];
  const out: Record<string, unknown> = {};

  for (const [key, spec] of Object.entries(schema)) {
    const raw = source[key];
    const empty = raw === undefined || raw.trim() === '';

    if (empty) {
      if (spec.default !== undefined) {
        out[key] = spec.default;
      } else if (spec.required !== false) {
        missing.push(key);
      } else {
        out[key] = undefined;
      }
      continue;
    }

    let parsed: unknown = raw;
    if (spec.parse) {
      try {
        parsed = spec.parse(raw);
      } catch (err) {
        invalid.push({ key, reason: err instanceof Error ? err.message : 'failed to parse' });
        continue;
      }
      if (typeof parsed === 'number' && Number.isNaN(parsed)) {
        invalid.push({ key, reason: 'expected a valid number' });
        continue;
      }
    }

    if (spec.enum && !spec.enum.includes(parsed)) {
      invalid.push({ key, reason: `must be one of: ${spec.enum.map(String).join(', ')}` });
      continue;
    }

    if (spec.validate) {
      const verdict = spec.validate(parsed);
      if (verdict === false) {
        invalid.push({ key, reason: 'failed validation' });
        continue;
      }
      if (typeof verdict === 'string') {
        invalid.push({ key, reason: verdict });
        continue;
      }
    }

    out[key] = parsed;
  }

  if (missing.length > 0 || invalid.length > 0) {
    throw new EnvValidationError(missing, invalid);
  }

  return Object.freeze(out);
}

import { AppError, fail, isAppError, ok, parseWithSchema, type ResultEnvelope, type SafeParseSchema } from './errors.js';
import { createLogger, type Logger } from './logger.js';

export type ActionAuthOption<TSession> =
  | (() => Promise<TSession | null | undefined> | TSession | null | undefined)
  | {
      getSession: () => Promise<TSession | null | undefined> | TSession | null | undefined;
      required?: boolean;
      authorize?: (session: TSession) => Promise<boolean> | boolean;
    };

export interface SafeActionContext<TInput, TSession> {
  input: TInput;
  session: TSession;
  requestId: string;
  logger: Logger;
}

export interface CreateSafeActionOptions<TInput, TOutput, TSession = null> {
  name?: string;
  auth?: ActionAuthOption<TSession>;
  input?: SafeParseSchema<TInput>;
  logger?: Logger;
  generateRequestId?: () => string;
  handler: (ctx: SafeActionContext<TInput, TSession>) => Promise<TOutput> | TOutput;
}

export function createSafeAction<TInput = unknown, TOutput = unknown, TSession = null>(
  options: CreateSafeActionOptions<TInput, TOutput, TSession>,
): (rawInput?: unknown) => Promise<ResultEnvelope<TOutput>> {
  const baseLogger = options.logger ?? createLogger({ service: options.name ?? 'action' });
  const makeRequestId = options.generateRequestId ?? (() => crypto.randomUUID());

  return async function safeAction(rawInput?: unknown): Promise<ResultEnvelope<TOutput>> {
    const requestId = makeRequestId();
    const stopTimer = baseLogger.startTimer();
    const logger = baseLogger.child({ requestId, ...(options.name ? { action: options.name } : {}) });

    try {
      let session = null as TSession;
      if (options.auth) {
        const authConfig =
          typeof options.auth === 'function' ? { getSession: options.auth, required: true } : options.auth;
        const resolved = await authConfig.getSession();
        if ((resolved === null || resolved === undefined) && authConfig.required !== false) {
          throw new AppError('unauthorized', 'Authentication required');
        }
        if (resolved !== null && resolved !== undefined && authConfig.authorize) {
          const allowed = await authConfig.authorize(resolved);
          if (!allowed) {
            throw new AppError('forbidden', 'You do not have permission to perform this action');
          }
        }
        session = (resolved ?? null) as TSession;
      }

      const parsedInput = options.input ? parseWithSchema(options.input, rawInput) : (rawInput as TInput);
      const data = await options.handler({ input: parsedInput, session, requestId, logger });
      return ok(data, requestId);
    } catch (error) {
      const durationMs = stopTimer();
      if (isAppError(error)) {
        logger.warn('Action failed with application error', {
          code: error.code,
          status: error.status,
          durationMs,
          errorMessage: error.message,
        });
        return fail(error, requestId);
      }

      logger.error('Action failed with unexpected error', {
        code: 'internal_error',
        durationMs,
        error,
      });
      return fail(new AppError('internal_error', 'Internal server error'), requestId);
    }
  };
}

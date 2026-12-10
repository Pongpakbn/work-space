export type HealthCheckResult = boolean | { ok: boolean; message?: string };

export type HealthCheckFn = () => Promise<HealthCheckResult> | HealthCheckResult;

export interface HealthHandlerOptions {
  service: string;
  version?: string;
  checks?: Record<string, HealthCheckFn>;
  timeoutMs?: number;
}

export interface HealthCheckReport {
  status: 'ok' | 'error';
  durationMs: number;
  message?: string;
}

export interface HealthResponseBody {
  status: 'ok' | 'degraded';
  service: string;
  version?: string;
  timestamp: string;
  checks: Record<string, HealthCheckReport>;
}

async function runCheckWithTimeout(fn: HealthCheckFn, timeoutMs: number): Promise<HealthCheckReport> {
  const start = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race<HealthCheckResult>([
      Promise.resolve().then(fn),
      new Promise<HealthCheckResult>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Check timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    if (typeof result === 'boolean') {
      return { status: result ? 'ok' : 'error', durationMs };
    }
    return {
      status: result.ok ? 'ok' : 'error',
      durationMs,
      ...(result.message ? { message: result.message } : {}),
    };
  } catch (error) {
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    return {
      status: 'error',
      durationMs,
      message: error instanceof Error ? error.message : 'Health check failed',
    };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export function createHealthHandler(options: HealthHandlerOptions): () => Promise<Response> {
  const timeoutMs = options.timeoutMs ?? 5000;
  const checksMap = options.checks ?? {};

  return async function healthHandler(): Promise<Response> {
    const entries = Object.entries(checksMap);
    const reports = await Promise.all(
      entries.map(async ([name, fn]) => [name, await runCheckWithTimeout(fn, timeoutMs)] as const),
    );
    const checks = Object.fromEntries(reports) as Record<string, HealthCheckReport>;
    const allOk = Object.values(checks).every((c) => c.status === 'ok');

    const body: HealthResponseBody = {
      status: allOk ? 'ok' : 'degraded',
      service: options.service,
      ...(options.version !== undefined ? { version: options.version } : {}),
      timestamp: new Date().toISOString(),
      checks,
    };

    return new Response(JSON.stringify(body), {
      status: allOk ? 200 : 503,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  };
}

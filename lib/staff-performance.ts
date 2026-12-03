import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

// Opt-in diagnostics: fixed stage names only. Never log arguments, SQL, results or errors.
type Stage = 'accessory.save' | 'accessory.media' | 'product.save' | 'product.upload'
  | 'auth.staff' | 'auth.session' | 'db.accessory-read' | 'db.accessory-write' | 'db.staff-auth'
  | 'db.acquire_begin' | 'db.configure' | 'db.work' | 'db.close' | 'db.product_save'
  | 'db.loyalty'
  | 'image.encode' | 'storage.upload';
type Outcome = 'ok' | 'error' | 'result_error';
const context = new AsyncLocalStorage<{ trace: string }>();
const enabled = () => process.env.STAFF_PERF_LOGS === '1';

export function startStaffSpan(stage: Stage) {
  const current = context.getStore();
  if (!enabled() || !current) return (_outcome: Outcome = 'ok') => { void _outcome; };
  const start = performance.now();
  let finished = false;
  return (outcome: Outcome = 'ok') => {
    if (finished) return;
    finished = true;
    const region = process.env.VERCEL_REGION ?? '';
    // Logging must never turn a successful write into an error response.
    try { console.info('[staff-perf]', JSON.stringify({ trace: current.trace, stage,
      ms: Math.round((performance.now() - start) * 10) / 10, outcome,
      region: /^[a-z]{3}\d$/.test(region) ? region : 'unknown',
    })); } catch { /* Diagnostics are best effort. */ }
  };
}

export async function traceStaff<T>(stage: Stage, run: () => Promise<T>): Promise<T> {
  if (!enabled()) return run();
  const execute = async () => {
    const finish = startStaffSpan(stage);
    try {
      const result = await run();
      const failed = result && typeof result === 'object' && 'status' in result && result.status === 'error';
      finish(failed ? 'result_error' : 'ok');
      return result;
    } catch (error) { finish('error'); throw error; }
  };
  return context.getStore() ? execute() : context.run({ trace: randomUUID() }, execute);
}

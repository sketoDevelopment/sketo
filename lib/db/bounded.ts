import "server-only";
import { traceStaff, startStaffSpan } from "@/lib/staff-performance";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import * as schema from "./schema";

type Database = ReturnType<typeof drizzle<typeof schema>>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Lane = "accessory-read" | "accessory-write" | "staff-auth";
type LaneWaiter = { resolve: (release: () => void) => void; timer: ReturnType<typeof setTimeout> };
type LaneState = { active: number; waiters: LaneWaiter[] };
declare global {
  var __sketoDatabaseLanesV2__: Partial<Record<Lane, LaneState>> | undefined;
}
const limits: Record<Lane, number> = { "accessory-read": 3, "accessory-write": 2, "staff-auth": 2 };
const maxWaiters = 12;
const admissionTimeoutMs = 12_000;

async function acquireLane(lane: Lane): Promise<() => void> {
  const lanes = globalThis.__sketoDatabaseLanesV2__ ??= {};
  const state = lanes[lane] ??= { active: 0, waiters: [] };
  const release = () => {
    const next = state.waiters.shift();
    if (next) {
      clearTimeout(next.timer);
      next.resolve(release);
    } else {
      state.active--;
    }
  };
  if (state.active < limits[lane]) {
    state.active++;
    return release;
  }
  if (state.waiters.length >= maxWaiters) {
    throw new Error("Сервис занят. Повторите попытку через несколько секунд.");
  }
  return new Promise<() => void>((resolve, reject) => {
    const waiter: LaneWaiter = {
      resolve,
      timer: setTimeout(() => {
        const index = state.waiters.indexOf(waiter);
        if (index !== -1) state.waiters.splice(index, 1);
        reject(new Error("Сервис занят. Повторите попытку через несколько секунд."));
      }, admissionTimeoutMs),
    };
    state.waiters.push(waiter);
  });
}

/** An operation owns its connection, so a deadline can close it without killing
 * another request. Admission is bounded: no unbounded pool wait queue.
 * SET LOCAL is deliberate: startup settings are not reliable with transaction poolers.
 * No automatic retry, especially after a potentially committed write.
 */
export async function withBoundedDatabase<T>(lane: Lane, run: (tx: Transaction) => Promise<T>): Promise<T> {
  return traceStaff(`db.${lane}`, () => runBoundedDatabase(lane, run));
}
async function runBoundedDatabase<T>(lane: Lane, run: (tx: Transaction) => Promise<T>): Promise<T> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const releaseLane = await acquireLane(lane);
  const writing = lane === "accessory-write";
  const acquired = startStaffSpan("db.acquire_begin");
  let client: ReturnType<typeof postgres>;
  try {
    client = postgres(url, { prepare: false, max: 1, connect_timeout: 5, idle_timeout: 5,
      max_lifetime: 60, connection: { application_name: `sketo-${lane}` } });
  } catch (error) {
    releaseLane();
    throw error;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closing: Promise<void> | undefined;
  const close = () => closing ??= client.end({ timeout: 0 });
  try {
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        // Do not merely reject Promise.race and leave a running query in the pool.
        void close().catch(() => {});
        reject(new Error(writing
          ? "Превышено время сохранения. Обновите карточку и проверьте результат перед повторной попыткой."
          : "Превышено время загрузки данных. Повторите попытку."));
      }, writing ? 45_000 : 12_000);
    });
    const operation = drizzle(client, { schema }).transaction(async tx => {
      acquired();
      // Transaction-local settings in one round trip; never leak through the pooler.
      await traceStaff("db.configure", () => tx.execute(sql`SELECT set_config('statement_timeout', '8s', true),
        set_config('lock_timeout', '2s', true), set_config('idle_in_transaction_session_timeout', '10s', true)`));
      return traceStaff("db.work", () => run(tx));
    }, { accessMode: writing ? "read write" : "read only" });
    return await Promise.race([operation, deadline]);
  } finally {
    acquired("error"); // No-op after successful acquisition.
    if (timer) clearTimeout(timer);
    try { await traceStaff("db.close", close); } finally { releaseLane(); }
  }
}

import 'server-only';
import postgres from 'postgres';
import { traceStaff } from '@/lib/staff-performance';
export async function loyaltyDb<T>(run: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
 return traceStaff('db.loyalty', () => runLoyaltyDb(run));
}
async function runLoyaltyDb<T>(run: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
 const url = process.env.DATABASE_URL;
 if(!url) throw new Error('Database unavailable');
 const client = postgres(url,{prepare:false,max:1,connect_timeout:5,idle_timeout:5});
 try { return await client.begin(async tx => {
  await tx`SELECT set_config('statement_timeout', '10s', true), set_config('lock_timeout', '5s', true)`;
  return run(tx);
 }) as T; } finally { await client.end({timeout:1}); }
}

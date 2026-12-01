import 'server-only';
import postgres from 'postgres';
export async function loyaltyDb<T>(run: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
 const url = process.env.DATABASE_URL;
 if(!url) throw new Error('Database unavailable');
 const client = postgres(url,{prepare:false,max:1,connect_timeout:5,idle_timeout:5});
 try { return await client.begin(async tx => {
  await tx`SET LOCAL statement_timeout = '10s'`;
  await tx`SET LOCAL lock_timeout = '5s'`;
  return run(tx);
 }) as T; } finally { await client.end({timeout:1}); }
}

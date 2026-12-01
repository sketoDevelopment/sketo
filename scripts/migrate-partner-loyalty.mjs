import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import postgres from 'postgres';
dotenv.config({path:'.env.local',quiet:true});
const sql=postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:5});
const migration=readFileSync('supabase/migrations/20261201010000_partner_loyalty.sql','utf8').replace(/^BEGIN;\s*/,'').replace(/COMMIT;\s*$/,'');
const dry=Symbol('dry');
try {
 await sql.begin(async tx=>{
  const [existing]=await tx`SELECT to_regclass('public.loyalty_accounts') AS present`;
  if(existing.present) { console.log('Partner loyalty tables already exist; no changes applied.');return; }
  await tx.unsafe(migration);
  console.log(JSON.stringify(await tx`SELECT enabled,earn_percent,spend_percent FROM public.loyalty_settings`));
  if(!process.argv.includes('--apply'))throw dry;
 });
 console.log('Migration complete. Program remains disabled until conditions are agreed.');
} catch(e) { if(e!==dry)throw e;console.log('Dry run passed; all changes rolled back.'); }
finally { await sql.end(); }

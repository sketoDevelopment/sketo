import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import postgres from 'postgres';
dotenv.config({path:'.env.local',quiet:true});
const sql=postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:5});
const migration=readFileSync('supabase/migrations/20261210010000_sale_banner_settings.sql','utf8').replace(/^BEGIN;\s*/,'').replace(/COMMIT;\s*$/,'');
const dry=Symbol('dry');
try {
 await sql.begin(async tx=>{
  const [existing]=await tx`SELECT to_regclass('public.catalog_promotion_settings') AS present`;
  if(existing.present) { console.log('Banner settings already exist.');return; }
  await tx.unsafe(migration);
  if(!process.argv.includes('--apply')) throw dry;
 });
 console.log('Banner settings migration complete; existing banner stays enabled.');
} catch(e) { if(e!==dry)throw e; console.log('Dry run passed; changes rolled back.'); }
finally { await sql.end(); }

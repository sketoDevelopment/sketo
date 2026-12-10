import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import postgres from 'postgres';
dotenv.config({path:'.env.local',quiet:true});
const sql=postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:5});
const migration=readFileSync('supabase/migrations/20261210020000_featured_product_promotion.sql','utf8').replace(/^BEGIN;\s*/,'').replace(/COMMIT;\s*$/,'');
const dry=Symbol('dry');
try {
 await sql.begin(async tx=>{
  const [existing]=await tx`SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='catalog_promotion_settings' AND column_name='featured_enabled') AS present`;
  if(existing.present) { console.log('Featured settings already exist.');return; }
  await tx.unsafe(migration);
  if(!process.argv.includes('--apply')) throw dry;
 });
 console.log('Featured promotion settings ready; prices unchanged.');
} catch(e) { if(e!==dry)throw e; console.log('Dry run passed; changes rolled back.'); }
finally { await sql.end(); }

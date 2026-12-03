import dotenv from 'dotenv';
import postgres from 'postgres';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const dir = 'reports/accessory-prices-2026-12-03/tc2750';
const manifest = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8'));
const changes = manifest.filter(r => r.status === 'update');
if (!process.argv.includes('--apply')) {
  console.log(JSON.stringify({mode:'dry-run', changes:changes.length, questions:manifest.filter(r=>r.status==='question').length}));
  process.exit(0);
}
dotenv.config({path:'.env.local',quiet:true});
dotenv.config({quiet:true});
const sql = postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:15});
const run = randomUUID();
try {
  const result = await sql.begin(async tx => {
    await tx`SET LOCAL lock_timeout = '5s'`;
    await tx`SET LOCAL statement_timeout = '30s'`;
    const before = await tx`SELECT * FROM public.accessory_variants ORDER BY id FOR UPDATE`;
    for (const c of changes) {
      const v = before.find(v=>v.id===c.id);
      if (!v || v.sku!==c.sku || v.product_id!==c.productId || v.currency!=='KZT' || Number(v.retail_price)!==c.oldPrice) throw new Error(`Snapshot mismatch: ${c.sku}`);
      if (!Number.isSafeInteger(c.price) || c.price<=0) throw new Error(`Invalid price: ${c.sku}`);
    }
    writeFileSync(`${dir}/backup-${run}.json`, JSON.stringify(before,null,2)+'\n',{flag:'wx'});
    const changed = await tx`
      UPDATE public.accessory_variants v SET retail_price=c.price
      FROM jsonb_to_recordset(${tx.json(changes.map(c=>({id:c.id,price:c.price})))}) AS c(id uuid,price numeric)
      WHERE v.id=c.id RETURNING v.id`;
    if (changed.length!==changes.length) throw new Error('Update count mismatch');
    const productIds=[...new Set(changes.map(c=>c.productId))];
    await tx`UPDATE public.accessory_products SET updated_at=clock_timestamp() WHERE id IN ${tx(productIds)}`;
    const logs=productIds.map(id=>({entity_type:'product',entity_id:id,action:'update',summary:'Уточнена цена TC2750 по подтверждению пользователя',diff:JSON.stringify({source:'poster-pdf-price-import',run,changes:changes.filter(c=>c.productId===id).map(c=>({sku:c.sku,before:c.oldPrice,after:c.price,source:c.source}))})}));
    await tx`INSERT INTO public.audit_logs ${tx(logs,'entity_type','entity_id','action','summary','diff')}`;
    const after=await tx`SELECT * FROM public.accessory_variants ORDER BY id`;
    for(const old of before){
      const current=after.find(v=>v.id===old.id);
      const change=changes.find(c=>c.id===old.id);
      // The database's BEFORE UPDATE trigger also refreshes updated_at.
      const expected={...old,retail_price:change?Number(change.price).toFixed(2):old.retail_price,updated_at:change?current.updated_at:old.updated_at};
      if(JSON.stringify(current)!==JSON.stringify(expected)) throw new Error(`Verification mismatch: ${old.sku}`);
    }
    return {run,updatedVariants:changed.length,updatedProducts:productIds.length,verifiedVariants:after.length};
  });
  const saved = await sql`SELECT sku, retail_price FROM public.accessory_variants WHERE sku='TC2750'`;
  if (saved.length !== 1 || Number(saved[0].retail_price) !== 214000) throw new Error('Post-commit price verification failed');
  result.confirmedPrice = Number(saved[0].retail_price);
  writeFileSync(`${dir}/result-${run}.json`,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} catch(e) {
  console.error('Import failed:', e.code ?? e.message);
  process.exitCode=1;
} finally { await sql.end(); }

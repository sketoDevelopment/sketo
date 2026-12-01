// Isolated fixture writes only. Storage is replaced with an in-memory stub.
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import postgres from 'postgres';
import {drizzle} from 'drizzle-orm/postgres-js';
import * as orm from 'drizzle-orm';
import * as pg from 'drizzle-orm/pg-core';
import sharp from 'sharp';
import dotenv from 'dotenv';
import assert from 'node:assert/strict';
dotenv.config({path:'.env.local',quiet:true});
const phase=process.argv[2];if(!['before','after'].includes(phase))throw Error('Use before or after');
const schemaName='staff_perf_'+crypto.randomUUID().replaceAll('-','');
const base=postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:5,onnotice:()=>{}});
const actorId=crypto.randomUUID(),productId=crypto.randomUUID();
let queries=0,connections=0;
function load(path,modules={}) {const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,require:name=>{ if (name === '@/lib/staff-performance') return { traceStaff: (_stage, run) => run(), startStaffSpan: () => () => {} };assert.ok(name in modules,name);return modules[name];},Buffer,File,crypto,process,setTimeout,clearTimeout});return exports;}
const schema=load('lib/db/schema.ts',{'drizzle-orm':orm,'drizzle-orm/pg-core':pg});
const bounded=load('lib/db/bounded.ts',{'server-only':{},'./schema':schema,'drizzle-orm':orm,postgres:(url,options)=>{connections++;return postgres(url,{...options,onnotice:()=>{},debug:()=>queries++});},'drizzle-orm/postgres-js':{drizzle:(client,options)=>{const db=drizzle(client,options);return {transaction:(run,config)=>db.transaction(async tx=>{await tx.execute(orm.sql.raw(`SET LOCAL search_path TO ${schemaName}, public`));return run(tx);},config)};}}});
const model=load('app/staff/accessories/editor-model.ts');
const data=load('app/staff/accessories/editor-data.ts',{'server-only':{},'drizzle-orm':orm,'@/lib/db/bounded':bounded,'@/lib/staff-auth':{requireStaff:async()=>({id:actorId})},'./editor-model':model});
const actions=load('app/staff/accessories/editor-actions.ts',{'drizzle-orm':orm,sharp,'next/cache':{revalidatePath(){},updateTag(){}},'@/lib/db/bounded':bounded,'@/lib/db/schema':schema,'@/lib/staff-auth':{requireStaff:async()=>({id:actorId})},'@/lib/supabase/admin':{createAdminClient:()=>({storage:{from:()=>({upload:async()=>({error:null}),getPublicUrl:path=>({data:{publicUrl:'https://example.invalid/'+path}})})}})},'@/lib/supabase/media-validation':load('lib/supabase/media-validation.ts'),'./editor-model':model,'./editor-data':data});
const results={phase,samples:3,storage:'stub: no real upload/delete',auth:'stub: excluded',scope:'isolated accessory fixture, 4 colours / 6 images / 3 languages',measurements:{}};
async function measure(name,run){const rows=[];for(let i=0;i<3;i++){queries=0;connections=0;const start=performance.now();await run();rows.push({ms:Math.round(performance.now()-start),queries,connections});}results.measurements[name]={medianMs:[...rows].map(r=>r.ms).sort((a,b)=>a-b)[1],runs:rows};console.log(name,JSON.stringify(results.measurements[name]));}
try {
 await base.unsafe(`CREATE SCHEMA ${schemaName}`);
 // LIKE does not copy foreign keys or triggers. Only the isolated tables are modified.
 for(const name of ['staff_members','audit_logs','accessory_products','accessory_variants','accessory_translations','accessory_images','accessory_import_rows']) await base.unsafe(`CREATE TABLE ${schemaName}.${name} (LIKE public.${name} INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES)`);
 await base.unsafe(`INSERT INTO ${schemaName}.staff_members(id,user_id,email,role) VALUES($1,$2,'fixture@example.invalid','editor')`,[actorId,crypto.randomUUID()]);
 await base.unsafe(`INSERT INTO ${schemaName}.accessory_products(id,slug,brand,category,name,editorial_state) VALUES($1,'benchmark-fixture','test','scales','Fixture','draft')`,[productId]);
 for(let i=0;i<4;i++) await base.unsafe(`INSERT INTO ${schemaName}.accessory_variants(id,product_id,sku,color_code,color_label,retail_price,currency,is_active,sort_order,availability) VALUES($1,$2,$3,$4,$4,12345,'KZT',true,$5,'in_stock')`,[crypto.randomUUID(),productId,'BENCH-'+i,'color-'+i,i]);
 for(const locale of ['ru','en','kz'])await base.unsafe(`INSERT INTO ${schemaName}.accessory_translations(product_id,locale,name,description) VALUES($1,$2,'Fixture','Description')`,[productId,locale]);
 for(let i=0;i<6;i++)await base.unsafe(`INSERT INTO ${schemaName}.accessory_images(id,product_id,url,alt,is_approved,sort_order) VALUES($1,$2,$3,'Fixture',true,$4)`,[crypto.randomUUID(),productId,`https://example.invalid/${i}.webp`,i]);
 // Production reads: no mutation, hard read-only transaction and short statement timeout.
 const publicTimes=[];for(let i=0;i<3;i++){const start=performance.now();await base.begin('READ ONLY',async tx=>{await tx`SET LOCAL statement_timeout='3s'`;await tx`SELECT p.id,p.slug,(SELECT count(*) FROM public.accessory_variants v WHERE v.product_id=p.id) variants FROM public.accessory_products p ORDER BY p.id LIMIT 20`;});publicTimes.push(Math.round(performance.now()-start));}
 results.productionReadOnlyMs=publicTimes;
 await measure('readEditor',()=>data.getAccessoryEditor(productId));
 await measure('saveDescription',async()=>{const p=await data.getAccessoryEditor(productId);p.translations[0].description+='.';const f=new FormData();f.set('product',JSON.stringify(p));const result=await actions.saveAccessory({},f);assert.equal(result.status,'success',result.message);assert.equal(result.product.variants.length,4);});
 const bytes=await sharp({create:{width:800,height:1000,channels:4,background:'#cc5544'}}).png().toBuffer();
 await measure('uploadTwoPhotos',async()=>{const p=await data.getAccessoryEditor(productId);p.images=p.images.filter(x=>!x.url.includes('/accessories/'));const f=new FormData();f.set('product',JSON.stringify(p));f.append('photos',new File([bytes],'one.png',{type:'image/png'}));f.append('photos',new File([bytes],'two.png',{type:'image/png'}));const result=await actions.saveAccessory({},f);assert.equal(result.status,'success',result.message);assert.equal(result.product.images.length,8);});
 // Conflict check must still reject stale versions without updating the fixture.
 const p=await data.getAccessoryEditor(productId);const f=new FormData();f.set('product',JSON.stringify({...p,version:'2000-01-01'}));assert.equal((await actions.saveAccessory({},f)).status,'error');
 writeFileSync(`/tmp/sketo-staff-${phase}.json`,JSON.stringify(results,null,2));
} finally {assert.match(schemaName,/^staff_perf_[a-f0-9]{32}$/);await base.unsafe(`DROP SCHEMA IF EXISTS ${schemaName} CASCADE`);await base.end();}

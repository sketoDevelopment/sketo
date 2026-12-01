// Runs real action/service code against an isolated, disposable PostgreSQL schema.
// No production profiles, orders, balances or catalog rows are changed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import vm from 'node:vm';
import ts from 'typescript';
import dotenv from 'dotenv';
import postgres from 'postgres';
dotenv.config({path:'.env.local',quiet:true});
const db=postgres(process.env.DATABASE_URL,{prepare:false,max:5,connect_timeout:5,onnotice:()=>{}});
const schema='loyalty_test_'+randomUUID().replaceAll('-','');
const ctx=new AsyncLocalStorage();
const customer=randomUUID(),other=randomUUID(),admin=randomUUID();
const cache=new Map();let dbCalls=0;
const map={
 './model':'lib/loyalty/model.ts',
 '@/lib/loyalty/model':'lib/loyalty/model.ts',
 '@/lib/loyalty/service':'lib/loyalty/service.ts',
 '@/app/cart/model':'app/cart/model.ts',
 '@/lib/equipment-price':'lib/equipment-price.ts',
};
function load(file) {
 if(cache.has(file))return cache.get(file);
 const exports={};cache.set(file,exports);
 const source=readFileSync(file,'utf8').replaceAll('public.',schema+'.');
 const require=name=>{
  if(map[name])return load(map[name]);
  if(name==='server-only')return {};
  if(name==='node:crypto')return {createHash};
  if(name==='next/cache')return {revalidatePath:()=>{}};
  if(name==='@/lib/halyk-rate')return {getEquipmentRate:async()=>null};
  if(name==='@/lib/supabase/server')return {createClient:async()=>({auth:{getUser:async()=>({data:{user:ctx.getStore()?.user?{id:ctx.getStore().user}:null}})}})};
  if(name==='@/lib/staff-auth')return {
   requireStaff:async()=>{if(!ctx.getStore()?.role)throw Error('Denied');return {userId:ctx.getStore().user,role:ctx.getStore().role};},
   requireAdmin:async()=>{if(ctx.getStore()?.role!=='admin')throw Error('Denied');return {userId:ctx.getStore().user,role:'admin'};},
  };
  if(name==='@/lib/loyalty/database')return {loyaltyDb:async fn=>{dbCalls++;return db.begin(async tx=>{await tx`SET LOCAL lock_timeout='5s'`;return fn(tx);});}};
  throw Error('Unexpected import: '+name);
 };
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require,console,FormData});return exports;
}
function form(values) {const f=new FormData();for(const [k,v]of Object.entries(values))for(const x of Array.isArray(v)?v:[v])f.append(k,String(x));return f;}
const as=(user,fn,role)=>ctx.run({user,role},fn);
const user=load('app/account/partner/actions.ts'),staff=load('app/staff/loyalty/actions.ts');
const invoke=(fn,values,identity=customer,role)=>as(identity,()=>fn({},form(values)),role);
const check=result=>{assert.equal(result.error,undefined,result.error);return result;};
try {
 await db.unsafe(`CREATE SCHEMA ${schema}`);
 await db.unsafe(`CREATE TABLE ${schema}.users(id uuid primary key); CREATE TABLE ${schema}.customer_profiles(user_id uuid primary key,full_name text,phone text,account_type text,company_name text,bin text);
 CREATE TABLE ${schema}.products(id uuid primary key,slug text,type text,status text,editorial_state text,name text,price_display text,equipment_price_eur text,equipment_price_from boolean default false);
 CREATE TABLE ${schema}.product_translations(product_id uuid,locale text,name text);
 CREATE TABLE ${schema}.accessory_products(id uuid primary key,slug text,name text,editorial_state text,volume_options jsonb CHECK(jsonb_typeof(volume_options)='array'));
 CREATE TABLE ${schema}.accessory_variants(id uuid primary key,product_id uuid,sku text,color_label text,retail_price numeric,currency text,is_active boolean,availability text);`);
 await db.unsafe(`INSERT INTO ${schema}.users VALUES ($1),($2),($3)`,[customer,other,admin]);
 const migration=readFileSync('supabase/migrations/20261201010000_partner_loyalty.sql','utf8').replace(/^BEGIN;\s*/,'').replace(/COMMIT;\s*$/,'').replaceAll('public.',schema+'.').replaceAll('auth.users',schema+'.users');
 await db.begin(tx=>tx.unsafe(migration));
 await db.unsafe(`INSERT INTO ${schema}.customer_profiles VALUES ($1,'Test','+77000000000','business','Test Company','123456789012'),($2,'Other','+77000000001','personal','','')`,[customer,other]);
 await db.unsafe(`INSERT INTO ${schema}.products(id,slug,type,status,editorial_state,name,price_display) VALUES ($1,'coffee-test','coffee','in_stock','published','Coffee','KZT 1,000,000')`,[randomUUID()]);
 const calls=dbCalls; assert.ok((await invoke(user.applyForProgram,{key:randomUUID()},null)).error);assert.equal(dbCalls,calls);
 assert.ok((await invoke(user.applyForProgram,{key:randomUUID()},other)).error);
 check(await invoke(user.applyForProgram,{key:randomUUID()}));
 const lines=JSON.stringify([{kind:'coffee',slug:'coffee-test',quantity:1,unitPrice:1,eligible:true}]);
 assert.ok((await invoke(user.calculateOrder,{lines})).error,'pending user must not order');
 assert.ok((await invoke(staff.updateEnrollment,{userId:customer,status:'approved',reason:'test'},other)).error);
 check(await invoke(staff.updateEnrollment,{userId:customer,status:'approved',reason:'test approval'},admin,'staff'));
 check(await invoke(staff.updateSettings,{enabled:'on',earn:5,spend:30,kinds:['coffee']},admin,'admin'));
 check(await invoke(staff.adjustBalance,{userId:customer,key:randomUUID(),mode:'purchase',amount:10000000,reference:'test-invoice',equipment:'Machine',reason:'Paid invoice'},admin,'admin'));
 assert.ok((await invoke(staff.adjustBalance,{userId:customer,key:randomUUID(),mode:'purchase',amount:10000000,reference:'test-invoice',equipment:'Machine',reason:'Repeat'},admin,'admin')).error,'duplicate paid invoice');
 const quote=check(await invoke(user.calculateOrder,{lines})).quote;
 assert.equal(quote.subtotal,100000000);assert.equal(quote.maximum,30000000);
 const request={key:randomUUID(),lines,bonus:300000,city:'astana',fingerprint:quote.fingerprint};
 const request2={...request,key:randomUUID()};
 const simultaneous=await Promise.all([invoke(user.submitPartnerOrder,request),invoke(user.submitPartnerOrder,request2)]);
 assert.equal(simultaneous.filter(r=>r.orderId).length,1,'concurrent reservations cannot overdraw');
 const success=simultaneous.find(r=>r.orderId),winner=simultaneous[0].orderId?request:request2;
 assert.equal(check(await invoke(user.submitPartnerOrder,winner)).orderId,success.orderId,'retry returns existing order');
 let [wallet]=await db.unsafe(`SELECT * FROM ${schema}.loyalty_accounts WHERE user_id=$1`,[customer]);assert.equal(Number(wallet.reserved),30000000);
 assert.ok((await invoke(user.cancelPartnerOrder,{orderId:success.orderId},other)).error,'cannot cancel someone else order');
 check(await invoke(staff.processOrder,{orderId:success.orderId,decision:'confirmed',note:'Confirmed'},admin,'staff'));
 check(await invoke(staff.processOrder,{orderId:success.orderId,decision:'confirmed',note:'Retry'},admin,'staff'));
 [wallet]=await db.unsafe(`SELECT * FROM ${schema}.loyalty_accounts WHERE user_id=$1`,[customer]);assert.equal(Number(wallet.balance),20000000);assert.equal(Number(wallet.reserved),0);
 check(await invoke(staff.processOrder,{orderId:success.orderId,decision:'refunded',note:'Refund'},admin,'admin'));
 const next=check(await invoke(user.submitPartnerOrder,{...request,key:randomUUID()}));
 assert.ok((await invoke(staff.adjustBalance,{userId:customer,key:randomUUID(),mode:'adjustment',amount:-400000,reason:'Invalid reserve debit'},admin,'admin')).error);
 check(await invoke(user.cancelPartnerOrder,{orderId:next.orderId}));
 [wallet]=await db.unsafe(`SELECT * FROM ${schema}.loyalty_accounts WHERE user_id=$1`,[customer]);assert.equal(Number(wallet.balance),50000000);assert.equal(Number(wallet.reserved),0);
 await db.unsafe(`UPDATE ${schema}.products SET price_display='KZT 2,000,000'`);
 assert.ok((await invoke(user.submitPartnerOrder,{...request,key:randomUUID()})).error,'price changes require recalculation');
 await assert.rejects(db.unsafe(`UPDATE ${schema}.loyalty_events SET amount=0`));
 const [sum]=await db.unsafe(`SELECT sum(amount) balance,sum(reserved_delta) reserved FROM ${schema}.loyalty_events WHERE user_id=$1`,[customer]);
 assert.equal(Number(sum.balance),Number(wallet.balance));assert.equal(Number(sum.reserved),Number(wallet.reserved));
 const [rights]=await db`SELECT has_table_privilege('authenticated',${schema+'.loyalty_accounts'},'SELECT') AS readable,has_table_privilege('authenticated',${schema+'.loyalty_accounts'},'UPDATE') AS writable`;
 assert.equal(rights.readable,false);assert.equal(rights.writable,false);
 const productId=randomUUID(),variantId=randomUUID();
 await db.unsafe(`INSERT INTO ${schema}.accessory_products VALUES ($1,'cup','Cup','published',$2::jsonb)`,[productId,db.json([{id:'large',value:'685',unit:'мл',price:'22310',currency:'KZT',skuByVariant:{[variantId]:'BZ2623'}}])]);
 await db.unsafe(`INSERT INTO ${schema}.accessory_variants VALUES ($1,$2,'fallback','Black',100,'KZT',true,'in_stock')`,[variantId,productId]);
 check(await invoke(staff.updateSettings,{enabled:'on',earn:5,spend:30,kinds:['accessory']},admin,'admin'));
 const accessoryLines=JSON.stringify([{kind:'accessory',slug:'cup',variantId,volumeId:'large',quantity:2,unitPrice:1}]);
 const accessoryQuote=check(await invoke(user.calculateOrder,{lines:accessoryLines})).quote;
 assert.equal(accessoryQuote.subtotal,4462000);assert.equal(accessoryQuote.items[0].sku,'BZ2623');
 assert.ok((await invoke(user.calculateOrder,{lines:accessoryLines.replace('large','invalid')})).error);
 check(await invoke(staff.updateSettings,{enabled:'on',earn:5,spend:30,kinds:['accessory'],excluded:['accessory:cup']},admin,'admin'));
 assert.equal(check(await invoke(user.calculateOrder,{lines:accessoryLines})).quote.maximum,0);
 console.log('PASS: auth, approval, verified prices, purchase credits, invoice deduplication, concurrent reservations, idempotency, ownership, confirmation, refunds, cancellation, reserved-balance protection, immutable ledger and reconciliation.');
} finally {await db.unsafe(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await db.end();}

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(path, dependencies = {}) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, {
  exports, require: name => name === 'server-only' ? {} : dependencies[name] ?? require(name), console,
 });
 return exports;
}
const model = load('lib/loyalty/model.ts');
const service = load('lib/loyalty/service.ts', {
 '@/lib/supabase/server': {}, '@/app/cart/model': { toMinorUnits: x => Number(x)*100, parseKztPrice: x => /^KZT \d+$/.test(x) ? Number(x.slice(4))*100 : null },
 '@/lib/equipment-price': { equipmentKztPrice: (_eur, rate) => rate ? 600000000 : null }, './model': model,
});
function database({ enabled=true, status='approved', from=false }={}) {
 return async (strings, ...values) => {
  const query=strings.join('?');
  if(query.includes('loyalty_accounts')) return [{ status, balance:300000000, reserved:0 }];
  if(query.includes('loyalty_settings')) return [{ enabled, spend_percent:30, eligible_kinds:['equipment','accessory','coffee'], excluded_keys:[] }];
  if(query.includes('accessory_products')) return [{name:'Cup',volume_options:[],retail_price:'1000',currency:'KZT'}];
  if(query.includes('products')) {
   assert.match(query, /IN \('in_stock','preorder'\)/);
   return [{name:values[0],price_display:'KZT 5700',equipment_price_eur:'11602.00',equipment_price_from:from}];
  }
  throw Error(query);
 };
}
const machine={kind:'equipment',slug:'linea-classic-s-av-2-group',quantity:1};
const coffee={kind:'coffee',slug:'african',quantity:1};
const cup={kind:'accessory',slug:'cup',variantId:'v',quantity:2};
test('Mixed order keeps coffee at retail price, never bonus-eligible even if enabled in legacy settings', async()=>{
 const q=await service.quoteCart(database(),'user',[coffee,cup],null);
 assert.equal(q.items.length,2);assert.equal(q.subtotal,770000);assert.equal(q.eligibleTotal,200000);assert.equal(q.maximum,60000);
});
test('Request-only equipment works without rate and does not look free',async()=>{
 const q=await service.quoteCart(database(),'user',[machine],null);
 assert.equal(q.items[0].needsQuote,true);assert.equal(q.subtotal,0);assert.equal(q.maximum,0);assert.equal(model.itemPrice(q.items[0]),'Цена уточняется');
});
test('From price requires agreement even when exchange rate exists',async()=>{
 const q=await service.quoteCart(database({from:true}),'user',[machine],{});assert.equal(q.items[0].needsQuote,true);assert.equal(q.maximum,0);
});
test('Preorder equipment with exact price can be requested',async()=>{
 const q=await service.quoteCart(database(),'user',[machine],{});assert.equal(q.subtotal,600000000);assert.equal(q.items[0].needsQuote,false);
});
test('Disabled bonus programme permits order, stores valid historical spending percentage',async()=>{
 const q=await service.quoteCart(database({enabled:false}),'user',[cup],null);assert.equal(q.maximum,0);assert.equal(q.percent,30);
});
test('Unapproved account cannot submit',async()=>{await assert.rejects(()=>service.quoteCart(database({status:'pending'}),'user',[cup],null));});
const original=[{...machine,name:'Machine',detail:'',sku:'',price:0,needsQuote:true,eligible:true},{...coffee,name:'Coffee',detail:'',sku:'',price:570000,eligible:true}];
test('Admin price correction preserves identity and excludes coffee from bonuses',()=>{
 const rows=model.revisedItems(original,['1','2'],['6000000','5700']);assert.equal(rows[0].price,600000000);assert.equal(rows[0].needsQuote,false);assert.equal(rows[1].eligible,false);
});
test('Removal uses zero quantity; cannot remove entire order',()=>{
 assert.equal(model.revisedItems(original,['0','1'],['','5700']).length,1);
 assert.throws(()=>model.revisedItems(original,['0','0'],['','']));
});
test('Invalid or unknown final prices and stale item lists are rejected',()=>{
 for(const price of ['-1','NaN','0','1.001'])assert.throws(()=>model.revisedItems(original,['1','1'],[price,'5700']));
 assert.throws(()=>model.revisedItems(original,['1'],['100']));
});
const userId='11111111-1111-1111-1111-111111111111';
const orderId='22222222-2222-2222-2222-222222222222';
function acceptance({status='awaiting_customer', revision=2, owner=true, enabled=true}={}) {
 const writes=[];
 const order={id:orderId,status,revision,items:[{...original[1],eligible:false}],subtotal:570000,eligible_total:200000,spend_percent:30,bonus:10000};
 const tx=async strings=>{const query=strings.join('?');if(query.includes('SELECT * FROM public.loyalty_orders'))return owner?[order]:[];if(query.includes('SELECT enabled'))return [{enabled}];writes.push(query);return [];};
 const actions=load('app/account/partner/actions.ts',{'next/cache':{revalidatePath(){}},'@/lib/loyalty/database':{loyaltyDb:f=>f(tx)},'@/lib/loyalty/service':{...service,customerId:async()=>userId,lockAccount:async()=>({status:'approved',balance:100000,reserved:10000}),event:async()=>writes.push('event')},'@/lib/loyalty/model':model,'@/lib/halyk-rate':{}});
 return {actions,writes};
}
const form=(revision=2,bonus='100')=>{const f=new FormData();f.set('orderId',orderId);f.set('revision',String(revision));f.set('bonus',bonus);return f;};
test('Customer accepts current revision and debit happens once; retry does not debit',async()=>{
 const first=acceptance();assert.ok((await first.actions.acceptRevisedOrder({},form())).success);assert.equal(first.writes.filter(x=>x.startsWith('UPDATE')).length,2);
 const retry=acceptance({status:'confirmed'});assert.ok((await retry.actions.acceptRevisedOrder({},form())).success);assert.equal(retry.writes.length,0);
});
test('Wrong owner, stale revision, excess bonuses and cancelled state cannot debit',async()=>{
 for(const [options,f] of [[{owner:false},form()],[{},form(1)],[{},form(2,'100000')],[{status:'cancelled'},form()],[{enabled:false},form()]]){
  const ctx=acceptance(options);assert.ok((await ctx.actions.acceptRevisedOrder({},f)).error);assert.equal(ctx.writes.length,0);
 }
});
test('All order management mutations require admin before touching database',async()=>{
 let reads=0;const actions=load('app/staff/loyalty/actions.ts',{'next/cache':{revalidatePath(){}},'@/lib/staff-auth':{requireAdmin:async()=>{throw Error('denied');}},'@/lib/loyalty/database':{loyaltyDb:()=>{reads++;}},'@/lib/loyalty/service':service,'@/lib/loyalty/model':model});
 for(const name of ['reviseOrder','processOrder'])assert.ok((await actions[name]({},form())).error);
 assert.equal(reads,0);
});
function management(order) {
 const writes=[];const events=[];
 const tx=async (strings,...values)=>{const query=strings.join('?');if(query.includes('SELECT * FROM public.loyalty_settings'))return [{enabled:true,eligible_kinds:['accessory','equipment'],excluded_keys:[],earn_percent:5}];if(query.includes('SELECT user_id'))return [{user_id:userId}];if(query.includes('SELECT * FROM public.loyalty_orders'))return [order];writes.push({query,values});return [];};tx.json=x=>x;
 const actions=load('app/staff/loyalty/actions.ts',{'next/cache':{revalidatePath(){}},'@/lib/staff-auth':{requireAdmin:async()=>({userId:'admin',role:'admin'})},'@/lib/loyalty/database':{loyaltyDb:f=>f(tx)},'@/lib/loyalty/service':{...service,lockAccount:async()=>({status:'approved',balance:100000,reserved:10000}),event:async(...args)=>events.push(args)},'@/lib/loyalty/model':model});
 return {actions,writes,events};
}
test('Admin revision stores agreed changes without requiring customer approval',async()=>{
 const originalItems=[{...coffee,name:'Coffee',detail:'',sku:'',price:570000,eligible:false},{...cup,name:'Cup',detail:'',sku:'',price:100000,eligible:true}];
 const ctx=management({status:'pending',revision:0,items:originalItems,bonus:10000,subtotal:770000,spend_percent:30});
 const f=form(0);f.set('bonus','0');f.set('note','Removed cup');f.append('quantity','1');f.append('quantity','0');f.append('price','5700');f.append('price','1000');
 assert.ok((await ctx.actions.reviseOrder({},f)).success);
 assert.equal(ctx.writes[0].values[0],-10000);
 assert.ok(ctx.writes[1].values.includes('pending'));
 assert.equal(ctx.events[0][3],'revision');assert.equal(ctx.events[0][10].before.items.length,2);assert.equal(ctx.events[0][10].after.items.length,1);
});
test('Admin can accept request-only and legacy awaiting-customer orders without bonuses',async()=>{
 for(const order of [{status:'awaiting_customer',revision:0,items:[],bonus:0},{status:'pending',revision:0,items:original,bonus:0}]){
  const ctx=management(order);const f=form(0);f.set('decision','confirmed');f.set('note','Accepted, discuss on WhatsApp');assert.ok((await ctx.actions.processOrder({},f)).success);assert.equal(ctx.writes.length,2);
 }
});
test('Unknown prices can stay blank during edits',()=>{
 const rows=model.revisedItems(original,['1','1'],['','5700']);assert.equal(rows[0].needsQuote,true);assert.equal(rows[0].price,0);
});
test('Unknown prices cannot cause an unpriced bonus debit',async()=>{
 const ctx=management({status:'pending',revision:0,items:original,bonus:10000});const f=form(0);f.set('decision','confirmed');f.set('note','Confirm');assert.ok((await ctx.actions.processOrder({},f)).error);assert.equal(ctx.writes.length,0);
});
test('Repeated approval does not debit twice',async()=>{
 const ctx=management({status:'confirmed',revision:0,items:original,bonus:0});const f=form(0);f.set('decision','confirmed');f.set('note','Confirm');assert.ok((await ctx.actions.processOrder({},f)).success);assert.equal(ctx.writes.length,0);
});
test('Agreed bonus amount is bounded by live balance and excludes coffee',async()=>{
 const ctx=management({status:'pending',revision:0,items:original,bonus:0,spend_percent:30});
 const f=form(0,'100000');f.set('note','Agreed');f.append('quantity','1');f.append('quantity','1');f.append('price','1000');f.append('price','5700');
 assert.ok((await ctx.actions.reviseOrder({},f)).error);assert.equal(ctx.writes.length,0);
});

function purchase({duplicate=false,retry=false,enabled=true,orderStatus='confirmed'}={}) {
 const writes=[],events=[];
 const tx=async(strings,...values)=>{
  const q=strings.join('?');
  if(q.includes('SELECT * FROM public.loyalty_settings'))return [{enabled,earn_percent:5}];
  if(q.includes('SELECT * FROM public.loyalty_orders'))return [{status:orderStatus,items:[original[0]]}];
  if(q.includes('SELECT id FROM public.loyalty_events'))return q.includes('request_key')?(retry?[{id:'old'}]:[]):q.includes('order_id')?(duplicate?[{id:'old'}]:[]):[];
  writes.push({q,values});return [];
 };
 const actions=load('app/staff/loyalty/actions.ts',{'next/cache':{revalidatePath(){}},'@/lib/staff-auth':{requireAdmin:async()=>({userId:'admin',role:'admin'})},'@/lib/loyalty/database':{loyaltyDb:f=>f(tx)},'@/lib/loyalty/service':{...service,lockAccount:async()=>({status:'approved',balance:0,reserved:0}),event:async(...args)=>events.push(args)},'@/lib/loyalty/model':model});
 const f=new FormData();for(const [key,value] of Object.entries({userId,key:orderId,orderId,mode:'purchase',reference:'Astana/123',reason:'Payment received; agreed award',equipment:'Machine',amount:'6000000',award:'350000'}))f.set(key,value);
 return {actions,f,writes,events};
}
test('Equipment payment suggests 5% but supports explicit admin award, audited against the order',async()=>{
 const ctx=purchase();assert.ok((await ctx.actions.adjustBalance({},ctx.f)).success);
 assert.equal(ctx.writes[0].values[0],35000000);assert.equal(ctx.events[0][7],orderId);
 assert.equal(ctx.events[0][10].suggested,30000000);assert.equal(ctx.events[0][10].paid,600000000);
});
test('Duplicate payment award, unaccepted order and disabled programme cannot credit',async()=>{
 for(const opts of [{duplicate:true},{orderStatus:'pending'},{enabled:false}]){
  const ctx=purchase(opts);assert.ok((await ctx.actions.adjustBalance({},ctx.f)).error);assert.equal(ctx.writes.length,0);
 }
 const retry=purchase({retry:true});assert.ok((await retry.actions.adjustBalance({},retry.f)).success);assert.equal(retry.writes.length,0);
});
test('Manual awards reject negative, fractional or zero bonus quantities',async()=>{
 for(const award of ['-1','0','1.5']) {const ctx=purchase();ctx.f.set('award',award);assert.ok((await ctx.actions.adjustBalance({},ctx.f)).error);assert.equal(ctx.writes.length,0);}
});

test('Customer submits in one action without fingerprint, with a bonus preference and no debit',async()=>{
 const writes=[];const events=[];
 const tx=async(strings,...values)=>{
  const q=strings.join('?');
  if(q.includes('SELECT id FROM public.loyalty_orders'))return [];
  if(q.includes('SELECT p.full_name'))return [{full_name:'Client',phone:'+77000000000',company_name:'Company',bin:'123'}];
  if(q.includes('INSERT INTO public.loyalty_orders')){writes.push({q,values});return [{id:orderId}];}
  writes.push({q,values});return [];
 };tx.json=x=>x;
 const actions=load('app/account/partner/actions.ts',{'next/cache':{revalidatePath(){}},'@/lib/loyalty/database':{loyaltyDb:f=>f(tx)},'@/lib/loyalty/service':{...service,customerId:async()=>userId,lockAccount:async()=>({status:'approved'}),quoteCart:async()=>({items:original,subtotal:570000,eligibleTotal:0,percent:30,maximum:0}),event:async(...args)=>events.push(args)},'@/lib/loyalty/model':model,'@/lib/halyk-rate':{getEquipmentRate:async()=>null}});
 const f=new FormData();f.set('key',orderId);f.set('city','astana');f.set('lines',JSON.stringify([machine,coffee]));f.set('useBonus','on');f.set('note','Call me');f.set('bonus','999999');
 const result=await actions.submitPartnerOrder({},f);assert.equal(result.orderId,orderId);
 const insert=writes.find(x=>x.q.includes('INSERT'));assert.equal(insert.values[8],0);assert.match(insert.values[9],/Клиент хочет использовать бонусы/);
 assert.equal(events[0][5],0);assert.equal(events[0][6],0);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=ts.transpileModule(readFileSync('app/staff/loyalty/actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function award(fields={},order={status:'confirmed',items:[{kind:'equipment'}]}) {
 const writes=[],events=[],exports={};
 class LoyaltyError extends Error {}
 const tx=async(strings,...values)=>{
  const sql=strings.join('?');
  if(sql.includes('loyalty_settings'))return [{enabled:true,earn_percent:10}];
  if(sql.includes('SELECT * FROM public.loyalty_orders'))return order?[order]:[];
  if(sql.includes('SELECT id FROM public.loyalty_events'))return [];
  if(sql.startsWith('UPDATE')){writes.push(values);return [];}
  throw new Error(sql);
 };
 const modules={
  'next/cache':{revalidatePath(){}},
  '@/lib/staff-auth':{requireAdmin:async()=>({role:'admin',userId:'admin'})},
  '@/lib/loyalty/database':{loyaltyDb:async fn=>fn(tx)},
  '@/lib/loyalty/service':{LoyaltyError,field:(f,k)=>f.get(k),uuid:v=>v,amount:v=>Number(v)*100,lockAccount:async()=>({status:'approved',balance:0,reserved:0}),event:async(...args)=>events.push(args)},
  '@/lib/loyalty/model':{}
 };
 vm.runInNewContext(source,{exports,require:name=>modules[name]});
 const form=new FormData();
 for(const [key,value] of Object.entries({userId:'user',key:'key',mode:'purchase',amount:'1000',reference:'invoice',equipment:'Machine',reason:'Paid',...fields}))form.set(key,value);
 return {result:await exports.adjustBalance({},form),writes,events};
}
test('unlinked purchase requires explicit external purchase confirmation',async()=>{
 const {result,writes,events}=await award();
 assert.match(result.error,/из карточки заказа/);assert.equal(writes.length,0);assert.equal(events.length,0);
});
test('order award records the order ID used by refunds',async()=>{
 const {result,events}=await award({orderId:'order'});
 assert.ok(result.success);assert.equal(events[0][7],'order');assert.equal(events[0][5],10000);
});
test('explicit external purchase remains available without an order',async()=>{
 const {result,events}=await award({externalPurchase:'on'});
 assert.ok(result.success);assert.equal(events[0][7],null);
});
test('external purchase confirmation cannot bypass invalid order checks',async()=>{
 for(const order of [null,{status:'pending',items:[{kind:'equipment'}]},{status:'confirmed',items:[{kind:'coffee'}]}]){
  const {result,writes}=await award({orderId:'order',externalPurchase:'on'},order);
  assert.match(result.error,/принятой заявки с оборудованием/);assert.equal(writes.length,0);
 }
});

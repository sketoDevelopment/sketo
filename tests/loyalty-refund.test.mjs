import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=ts.transpileModule(readFileSync('app/staff/loyalty/actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function refund({balance=50000,reserved=10000,bonus=10000,earned=30000,status='confirmed',decision='refunded',enabled=true}={}) {
 const writes=[],events=[],exports={};
 class LoyaltyError extends Error {}
 const tx=async (strings,...values)=>{
  const sql=strings.join('?');
  if(sql.includes('SELECT user_id'))return [{user_id:'user'}];
  if(sql.includes('SELECT * FROM public.loyalty_orders'))return [{status,revision:0,bonus,items:[]}];
  if(sql.includes('loyalty_settings'))return [{enabled}];
  if(sql.includes('sum(amount)'))return [{total:String(earned)}];
  if(sql.startsWith('UPDATE')){writes.push({sql,values});return [];}
  throw new Error(`Unexpected SQL: ${sql}`);
 };
 const modules={
  'next/cache':{revalidatePath(){}},
  '@/lib/staff-auth':{requireAdmin:async()=>({role:'admin',userId:'admin'})},
  '@/lib/loyalty/database':{loyaltyDb:async fn=>fn(tx)},
  '@/lib/loyalty/service':{LoyaltyError,field:(f,k)=>f.get(k),uuid:v=>v,lockAccount:async()=>({balance,reserved,status:'approved'}),event:async(...args)=>events.push(args)},
  '@/lib/loyalty/model':{needsPricing:()=>false}
 };
 vm.runInNewContext(source,{exports,require:name=>modules[name]});
 const form=new FormData();for(const [k,v] of Object.entries({orderId:'order',decision,note:'Возврат',revision:'0'}))form.set(k,v);
 return {result:await exports.processOrder({},form),writes,events};
}
test('refund restores spent bonuses and reverses the award linked to this order',async()=>{
 const {result,writes,events}=await refund();
 assert.ok(result.success);assert.equal(writes.length,2);
 assert.equal(writes[0].values[0],-20000);assert.equal(writes[0].values[1],0);
 assert.equal(events[0][5],-20000);assert.equal(events[0][10].reversedAward,30000);
});
test('refund without a purchase award restores spent bonuses',async()=>{
 const {result,writes}=await refund({earned:0});assert.ok(result.success);assert.equal(writes[0].values[0],10000);
});
test('spent or reserved award blocks refund before any write',async()=>{
 for(const values of [{balance:5000,reserved:0},{balance:25000,reserved:10000}]){
  const {result,writes,events}=await refund(values);assert.match(result.error,/использованы или зарезервированы/);assert.equal(writes.length,0);assert.equal(events.length,0);
 }
});
test('repeated refund does not change balance or add ledger events',async()=>{
 const {result,writes,events}=await refund({status:'refunded'});assert.ok(result.success);assert.equal(writes.length,0);assert.equal(events.length,0);
});

test('disabled programme blocks confirmation with bonuses before any write',async()=>{
 const {result,writes,events}=await refund({status:'pending',decision:'confirmed',enabled:false});
 assert.match(result.error,/программа выключена/);assert.equal(writes.length,0);assert.equal(events.length,0);
});
test('disabled programme still allows orders without bonuses and refunds',async()=>{
 const accepted=await refund({status:'pending',decision:'confirmed',enabled:false,bonus:0});
 assert.ok(accepted.result.success);
 const returned=await refund({enabled:false});assert.ok(returned.result.success);
});
test('enabled programme confirms and deducts the reserved bonus',async()=>{
 const {result,writes}=await refund({status:'pending',decision:'confirmed'});
 assert.ok(result.success);assert.equal(writes[0].values[0],-10000);assert.equal(writes[0].values[1],-10000);
});

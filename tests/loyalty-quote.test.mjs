import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {createHash} from 'node:crypto';
function load(path,modules={}) {
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>modules[name]});
 return exports;
}
const service=load('lib/loyalty/service.ts',{'server-only':{},'node:crypto':{createHash},'@/lib/supabase/server':{},'@/app/cart/model':load('app/cart/model.ts'),'@/lib/equipment-price':{equipmentKztPrice:()=>null},'./model':load('lib/loyalty/model.ts')});
function database(){
 const queries=[];
 const tx=async strings=>{
  const sql=strings.join('?');queries.push(sql);
  if(sql.includes('accessory_products'))return [{slug:'cup',name:'Cup',volume_options:[],id:'green',sku:'G1',color_label:'Green',retail_price:'1000',currency:'KZT'}];
  if(sql.includes('FROM public.products'))return [{slug:'machine',type:'equipment',name:'Machine',equipment_price_from:false},{slug:'coffee',type:'coffee',name:'Coffee',price_display:'KZT 5000'}];
  if(sql.includes('loyalty_accounts'))return [{status:'approved',balance:100000,reserved:0}];
  if(sql.includes('loyalty_settings'))return [{enabled:true,eligible_kinds:['accessory','equipment'],excluded_keys:[],spend_percent:30}];
  throw new Error(sql);
 };tx.array=x=>x;
 return {tx,queries};
}
const selection=[{kind:'accessory',slug:'cup',variantId:'green',quantity:2},{kind:'equipment',slug:'machine',quantity:1},{kind:'coffee',slug:'coffee',quantity:1}];
test('mixed cart reads products in two batches before locking account; coffee cannot spend bonuses',async()=>{
 const {tx,queries}=database();const quote=await service.quoteCart(tx,'user',selection,null);
 assert.equal(queries.length,4);assert.match(queries[0],/accessory_products/);assert.match(queries[1],/FROM public.products/);assert.match(queries[2],/FOR UPDATE/);
 assert.equal(quote.items[0].price,100000);assert.equal(quote.items[0].eligible,true);
 assert.equal(quote.items[1].needsQuote,true);assert.equal(quote.items[2].eligible,false);
 assert.equal(quote.maximum,0);
});
test('batch lookup still rejects missing variants and product kinds',async()=>{
 for(const line of [{...selection[0],variantId:'missing'},{...selection[1],kind:'coffee'}]){
  const {tx}=database();await assert.rejects(service.quoteCart(tx,'user',[line],null),/недоступна/);
 }
});

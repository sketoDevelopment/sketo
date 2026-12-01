import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const exports={};
vm.runInNewContext(ts.transpileModule(readFileSync('lib/loyalty/model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports});
const {maximumSpend,parseSelections}=exports;
test('partial payment respects eligible subtotal, balance and existing reservations',()=>{
 assert.equal(maximumSpend(30000000,0,100000000,100000000,30),30000000);
 assert.equal(maximumSpend(30000000,20000000,100000000,100000000,50),10000000);
 assert.equal(maximumSpend(30000000,0,20000000,100000000,30),6000000);
 assert.equal(maximumSpend(30000000,0,0,100000000,30),0);
});
test('rounds down to tenge; never covers full order; validates bounds',()=>{
 assert.equal(maximumSpend(100000,0,12345,12345,30),3700);
 assert.equal(maximumSpend(100000,0,100,100,99),0);
 assert.throws(()=>maximumSpend(100,101,100,100,30));
 assert.throws(()=>maximumSpend(100,0,100,100,100));
 assert.throws(()=>maximumSpend(100,0,101,100,30));
});
test('cart parser ignores client prices and rejects duplicates/invalid quantities',()=>{
 const item={kind:'accessory',slug:'cup',variantId:'black',quantity:1,price:1,eligible:true};
 assert.equal(parseSelections(JSON.stringify([item]))[0].price,undefined);
 assert.throws(()=>parseSelections(JSON.stringify([item,item])));
 for(const quantity of [0,100,1.5,-1])assert.throws(()=>parseSelections(JSON.stringify([{...item,quantity}])));
 assert.throws(()=>parseSelections(JSON.stringify([{kind:'coffee',slug:'lot',variantId:'fake',quantity:1}])));
});

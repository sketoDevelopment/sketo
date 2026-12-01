import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AsyncLocalStorage} from 'node:async_hooks';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function setup(enabled=true,brokenLogger=false){const exports={},logs=[];const env={STAFF_PERF_LOGS:enabled?'1':'0',VERCEL_REGION:'bom1'};const modules={'server-only':{},'node:async_hooks':{AsyncLocalStorage},'node:crypto':{randomUUID}};
 vm.runInNewContext(ts.transpileModule(readFileSync('lib/staff-performance.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>modules[name],process:{env},performance,console:{info:(tag,payload)=>{if(brokenLogger)throw Error('log unavailable');assert.equal(tag,'[staff-perf]');logs.push(JSON.parse(payload));}}});
 return {...exports,logs,env};}
test('disabled diagnostics execute operation once and write no logs',async()=>{const h=setup(false);let calls=0;const value={secret:'must not log'};assert.equal(await h.traceStaff('accessory.save',async()=>{calls++;return value;}),value);assert.equal(calls,1);assert.equal(h.logs.length,0);});
test('nested spans share trace, concurrent operations are isolated, no results or error text leak',async()=>{const h=setup();const secret='private customer data';const failure=new Error(secret);
 await Promise.all([h.traceStaff('accessory.save',()=>h.traceStaff('db.work',async()=>({secret}))),h.traceStaff('product.save',()=>h.traceStaff('db.product_save',async()=>({status:'error',message:secret})))]);
 assert.equal(h.logs.length,4);assert.equal(h.logs.find(x=>x.stage==='db.work').trace,h.logs.find(x=>x.stage==='accessory.save').trace);assert.notEqual(h.logs.find(x=>x.stage==='accessory.save').trace,h.logs.find(x=>x.stage==='product.save').trace);
 assert.equal(h.logs.find(x=>x.stage==='product.save').outcome,'result_error');
 await assert.rejects(h.traceStaff('storage.upload',async()=>{throw failure;}),e=>e===failure);
 assert.equal(h.logs.at(-1).outcome,'error');assert.equal(JSON.stringify(h.logs).includes(secret),false);
 for(const row of h.logs){assert.deepEqual(Object.keys(row).sort(),['ms','outcome','region','stage','trace']);assert.equal(row.region,'bom1');assert.ok(row.ms>=0);}
});
test('a timing is emitted once and logging failure cannot break a write',async()=>{const h=setup();await h.traceStaff('accessory.save',async()=>{const done=h.startStaffSpan('db.acquire_begin');done();done('error');});assert.equal(h.logs.filter(x=>x.stage==='db.acquire_begin').length,1);assert.equal(await setup(true,true).traceStaff('accessory.save',async()=>42),42);});

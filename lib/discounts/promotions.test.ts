import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promotionVisible } from './promotions';
const start='2026-12-10T00:00:00+05:00';
const end='2026-12-11T00:00:00+05:00';
test('disabled blocks stay hidden regardless of their schedule',()=>{
 assert.equal(promotionVisible(false,null,null),false);
 assert.equal(promotionVisible(false,start,end,Date.parse(start)),false);
});
test('promotion starts inclusively and ends exclusively in Kazakhstan time',()=>{
 assert.equal(promotionVisible(true,start,end,Date.parse(start)-1),false);
 assert.equal(promotionVisible(true,start,end,Date.parse(start)),true);
 assert.equal(promotionVisible(true,start,end,Date.parse(end)-1),true);
 assert.equal(promotionVisible(true,start,end,Date.parse(end)),false);
});
test('blank dates do not restrict display and malformed dates fail closed',()=>{
 assert.equal(promotionVisible(true,null,null),true);
 assert.equal(promotionVisible(true,'invalid',null),false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discountedPrice, discountPercent, discountMap, type DiscountRule, type DiscountProduct } from './model';
const cup: DiscountProduct = {key:'accessory:cup',name:'Cup',kind:'accessory',categories:['accessory:drinkware']};
const coffee: DiscountProduct = {key:'coffee:lot',name:'Lot',kind:'coffee',categories:['coffee:profiles','coffee:microlot']};
function rule(scope: DiscountRule['scope'], targets: string[], percent = 10, enabled = true): DiscountRule {
 return {id:'test',name:'Test',scope,targets,percent,enabled};
}
test('10% off 23,000 KZT is exactly 20,700 KZT in minor units', () => assert.equal(discountedPrice(2300000,10),2070000));
test('price on request and zero remain unchanged', () => {
 assert.equal(discountedPrice(null,30),null); assert.equal(discountedPrice(0,30),0);
});
test('rounding preserves minor units and a positive price', () => {
 assert.equal(discountedPrice(105,10),95); assert.equal(discountedPrice(1,99),1);
 for(const percent of [0,-1,100,10.5,NaN]) assert.equal(discountedPrice(100,percent),100);
});
test('all, kind, category and product targets match only their own scope', () => {
 for (const r of [rule('all',[]),rule('kind',['accessory']),rule('category',['accessory:drinkware']),rule('product',['accessory:cup'])]) assert.equal(discountPercent(cup,[r]),10);
 for (const r of [rule('kind',['coffee']),rule('category',['equipment:drinkware']),rule('product',['accessory:other'])]) assert.equal(discountPercent(cup,[r]),0);
 assert.equal(discountPercent(coffee,[rule('category',['coffee:microlot'])]),10);
});
test('overlapping discounts use maximum, never stack', () => {
 assert.equal(discountPercent(cup,[rule('all',[],10),rule('kind',['accessory'],20),rule('product',['accessory:cup'],15)]),20);
});
test('turning off a promotion reveals remaining discount, then base price', () => {
 const rules = [rule('all',[],10),rule('product',['accessory:cup'],20,false)];
 assert.deepEqual(discountMap([cup,coffee],rules),{'accessory:cup':10,'coffee:lot':10});
 rules[0].enabled=false;
 assert.deepEqual(discountMap([cup,coffee],rules),{});
 assert.equal(discountedPrice(2300000,discountPercent(cup,rules)),2300000);
});

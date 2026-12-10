import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectSaleProduct, type SaleProduct } from './featured';
const text = {name:'Чайник',detail:'Белый'};
const kettle:SaleProduct = {key:'accessory:kettle',href:'/accessories/kettle',image:'/kettle.webp',base:6150000,priority:0,content:{ru:text,en:text,kz:text}};
test('featured product and discount always belong to the same offer', () => {
  const cup = {...kettle,key:'accessory:cup',priority:2,base:2300000};
  const selected=selectSaleProduct([kettle,cup],{'accessory:cup':20,'accessory:kettle':10},null);
  assert.equal(selected?.key,cup.key); assert.equal(selected?.base,2300000); assert.equal(selected?.percent,20);
});
test('quotes and missing photos cannot become priced banner offers', () => {
  assert.equal(selectSaleProduct([{...kettle,base:null},{...kettle,image:''}],{'accessory:kettle':90},null),null);
  assert.equal(selectSaleProduct([{...kettle,base:null,equipmentPriceEur:'1000'}],{'accessory:kettle':10},null),null);
});
test('ending a sale restores normal presentation instead of retaining old percent', () => {
  const selected=selectSaleProduct([kettle],{},null);
  assert.equal(selected?.percent,0); assert.equal(selected?.base,6150000);
});

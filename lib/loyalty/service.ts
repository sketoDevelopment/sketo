import 'server-only';
import { createHash } from 'node:crypto';
import type postgres from 'postgres';
import { createClient } from '@/lib/supabase/server';
import { parseKztPrice, toMinorUnits } from '@/app/cart/model';
import { equipmentKztPrice, type EquipmentRate } from '@/lib/equipment-price';
import { maximumSpend, type Selection, type Quote, type QuoteItem } from './model';
export class LoyaltyError extends Error {}
export async function customerId() {
 const client = await createClient(); const {data:{user},error} = await client.auth.getUser();
 if(error || !user) throw new LoyaltyError('Войдите в личный кабинет.');
 return user.id;
}
export function amount(value: FormDataEntryValue | null, signed = false) {
 const text = String(value ?? '').trim();
 if (!(signed ? /^-?\d{1,10}(\.\d{1,2})?$/ : /^\d{1,10}(\.\d{1,2})?$/).test(text)) throw new LoyaltyError('Укажите корректную сумму в тенге.');
 const n = Math.round(Number(text)*100); if(!Number.isSafeInteger(n)) throw new LoyaltyError('Некорректная сумма.'); return n;
}
export function field(form:FormData,key:string,max=2000) {
 const v=String(form.get(key)??'').trim(); if(!v || v.length>max) throw new LoyaltyError('Заполните обязательные поля.'); return v;
}
export function uuid(value:string) { if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new LoyaltyError('Некорректный идентификатор.'); return value; }
export async function lockAccount(tx:postgres.TransactionSql,id:string) {
 const [row]=await tx`SELECT * FROM public.loyalty_accounts WHERE user_id=${id} FOR UPDATE`;
 if(!row) throw new LoyaltyError('Сначала подайте заявку на подключение программы.'); return row;
}
export async function event(tx:postgres.TransactionSql,userId:string|null,actorId:string,kind:string,reason:string,delta=0,reserved=0,orderId:string|null=null,reference:string|null=null,key:string|null=null,metadata:Record<string,unknown>={}) {
 await tx`INSERT INTO public.loyalty_events(user_id,actor_id,kind,reason,amount,reserved_delta,order_id,reference,request_key,metadata)
 VALUES(${userId},${actorId},${kind},${reason},${delta},${reserved},${orderId},${reference},${key},${tx.json(metadata as postgres.JSONValue)})`;
}
export async function quoteCart(tx:postgres.TransactionSql,userId:string,selection:Selection[],rate:EquipmentRate|null):Promise<Quote> {
 if(selection.some(line=>line.kind==='coffee')) throw new LoyaltyError('Кофе не продаётся оптом и не входит в партнёрский заказ. Оформите его отдельно через обычную корзину.');
 const account=await lockAccount(tx,userId);
 if(account.status!=='approved') throw new LoyaltyError('Программа доступна после подтверждения менеджером.');
 const [settings]=await tx`SELECT * FROM public.loyalty_settings WHERE id=true FOR SHARE`;
 if(!settings?.enabled) throw new LoyaltyError('Бонусная программа пока не активна. Свяжитесь с менеджером.');
 const items:QuoteItem[]=[];
 for(const line of selection) {
  let price:number|null=null, name='', detail='',sku='';
  if(line.kind==='accessory') {
   if(!line.variantId) throw new LoyaltyError('Выберите цвет аксессуара.');
   const [p]=await tx`SELECT p.name,p.volume_options,v.id,v.sku,v.color_label,v.retail_price::text,v.currency FROM public.accessory_products p JOIN public.accessory_variants v ON v.product_id=p.id
    WHERE p.slug=${line.slug} AND p.editorial_state='published' AND v.id::text=${line.variantId} AND v.is_active AND v.availability='in_stock'`;
   if(!p) throw new LoyaltyError(`Позиция ${line.slug} недоступна. Обновите корзину.`);
   const volumes=p.volume_options as {id:string;price:string;currency:string;value:string;unit:string;skuByVariant?:Record<string,string>}[];
   const volume=volumes.find(v=>v.id===line.volumeId);
   if((volumes.length && !volume) || (!volumes.length && line.volumeId) || (volume?.skuByVariant && !volume.skuByVariant[line.variantId])) throw new LoyaltyError('Выбранный объём недоступен.');
   const option=volume ?? {price:p.retail_price as string,currency:p.currency as string};
   price=option.currency==='KZT'?toMinorUnits(option.price):null;
   name=p.name; detail=[p.color_label,volume?`${volume.value} ${volume.unit}`:''].filter(Boolean).join(', ');
   sku=volume?.skuByVariant?.[line.variantId] ?? p.sku;
  } else {
   const [p]=await tx`SELECT p.*,t.name AS translated_name FROM public.products p LEFT JOIN public.product_translations t ON t.product_id=p.id AND t.locale='ru' WHERE p.slug=${line.slug} AND p.type=${line.kind} AND p.editorial_state='published' AND p.status='in_stock'`;
   if(!p) throw new LoyaltyError(`Позиция ${line.slug} недоступна.`);
   if(line.kind==='equipment' && p.equipment_price_from) throw new LoyaltyError('Для оборудования с ценой «от» сначала согласуйте комплектацию с менеджером.');
   price=line.kind==='equipment'?equipmentKztPrice(p.equipment_price_eur,rate):parseKztPrice(p.price_display??'');
   name=p.translated_name || p.name || p.slug;
  }
  if(price===null || price<=0) throw new LoyaltyError(`Цена «${name}» требует уточнения. Оформите эту позицию через WhatsApp.`);
  items.push({...line,name,detail,sku,price,eligible:settings.eligible_kinds.includes(line.kind) && !settings.excluded_keys.includes(`${line.kind}:${line.slug}`)});
 }
 const subtotal=items.reduce((n,x)=>n+x.price*x.quantity,0), eligibleTotal=items.reduce((n,x)=>n+(x.eligible?x.price*x.quantity:0),0);
 if(!Number.isSafeInteger(subtotal)||subtotal>9e12) throw new LoyaltyError('Слишком большая сумма заказа.');
 const percent=Number(settings.spend_percent),available=Number(account.balance)-Number(account.reserved);
 const fingerprint=createHash('sha256').update(JSON.stringify({items,subtotal,eligibleTotal,percent})).digest('hex');
 return {items,subtotal,eligibleTotal,percent,available,maximum:maximumSpend(Number(account.balance),Number(account.reserved),eligibleTotal,subtotal,percent),fingerprint};
}

'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/staff-auth';
import { loyaltyDb } from '@/lib/loyalty/database';
import { lockAccount,event,LoyaltyError,field,amount,uuid } from '@/lib/loyalty/service';
import { revisedItems, needsPricing, maximumSpend, type QuoteItem, type ActionState } from '@/lib/loyalty/model';
async function run(work:()=>Promise<void>):Promise<ActionState> {
 try { await work(); revalidatePath('/staff/loyalty');revalidatePath('/account/partner');revalidatePath('/account');return {success:'Сохранено.'}; }
 catch(e) { return {error:e instanceof LoyaltyError?e.message:'Не удалось сохранить. Обновите страницу и проверьте результат перед повтором.'}; }
}
export async function updateEnrollment(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),id=uuid(field(form,'userId')),status=field(form,'status'),reason=field(form,'reason');
 if(!['approved','rejected','suspended'].includes(status))throw new LoyaltyError('Некорректный статус.');
 await loyaltyDb(async tx=>{const a=await lockAccount(tx,id);if(a.status===status)return;
 await tx`UPDATE public.loyalty_accounts SET status=${status} WHERE user_id=${id}`;
 await event(tx,id,actor.userId,'enrollment',reason,0,0,null,null,null,{from:a.status,to:status});});
 }); }
export async function updateSettings(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),earn=Number(form.get('earn')),spend=Number(form.get('spend')),enabled=form.get('enabled')==='on';
 if(!Number.isInteger(earn)||earn<0||earn>100||!Number.isInteger(spend)||spend<1||spend>99)throw new LoyaltyError('Начисление: 0–100%. Списание: 1–99%.');
 const kinds=form.getAll('kinds').map(String);if(!kinds.every(k=>['accessory','equipment'].includes(k)))throw new LoyaltyError('Некорректный ассортимент.');
 const excluded=form.getAll('excluded').map(String);
 if(excluded.length>500||!excluded.every(k=>/^(accessory|equipment):[a-z0-9-]{1,200}$/.test(k)))throw new LoyaltyError('Исключения: accessory:slug или equipment:slug, по одному на строку.');
 await loyaltyDb(async tx=>{const [before]=await tx`SELECT * FROM public.loyalty_settings WHERE id=true FOR UPDATE`;
 await tx`UPDATE public.loyalty_settings SET enabled=${enabled},earn_percent=${earn},spend_percent=${spend},eligible_kinds=${tx.array(kinds)},excluded_keys=${tx.array(excluded)} WHERE id=true`;
 await event(tx,null,actor.userId,'settings','Изменение условий программы',0,0,null,null,null,{before,after:{enabled,earn,spend,kinds,excluded}});});
 }); }
export async function adjustBalance(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),id=uuid(field(form,'userId')),key=uuid(field(form,'key')),reason=field(form,'reason');
 const mode=field(form,'mode'),reference=mode==='purchase'?field(form,'reference',200):null;
 const value=amount(form.get('amount'),mode==='adjustment');
 if(value===0 || !['purchase','adjustment'].includes(mode))throw new LoyaltyError('Укажите ненулевую сумму.');
 const equipment=mode==='purchase'?field(form,'equipment',500):'';
 const orderId=mode==='purchase' && form.get('orderId')?uuid(field(form,'orderId')):null;
 if(mode==='purchase'&&!orderId&&form.get('externalPurchase')!=='on')throw new LoyaltyError('Для заявки сайта начисляйте бонусы из карточки заказа. Для отдельной покупки подтвердите, что она оформлена вне сайта.');
 await loyaltyDb(async tx=>{
 const a=await lockAccount(tx,id);
 const [existing]=await tx`SELECT id FROM public.loyalty_events WHERE request_key=${key}`;if(existing)return;
 let delta=value,rate=0;
 if(mode==='purchase') {
  if(a.status!=='approved'||value<0)throw new LoyaltyError('Начисление доступно подтверждённому партнёру.');
  const [settings]=await tx`SELECT * FROM public.loyalty_settings WHERE id=true FOR SHARE`;
  if(!settings.enabled)throw new LoyaltyError('Сначала включите бонусную программу.');
  if(orderId){
   const [order]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${orderId} AND user_id=${id} FOR UPDATE`;
   if(!order || order.status!=='confirmed' || !(order.items as QuoteItem[]).some(item=>item.kind==='equipment'))throw new LoyaltyError('Начисление доступно для принятой заявки с оборудованием.');
   const [awarded]=await tx`SELECT id FROM public.loyalty_events WHERE order_id=${orderId} AND kind='purchase'`;
   if(awarded)throw new LoyaltyError('По этой заявке бонусы уже начислены. Для изменения используйте корректировку баланса.');
  }
  const [duplicate]=await tx`SELECT id FROM public.loyalty_events WHERE reference=${reference}`;
  if(duplicate)throw new LoyaltyError('По этому документу бонусы уже начислены.');
  rate=settings.earn_percent;delta=Number(BigInt(value)*BigInt(rate)/BigInt(10000))*100;
  if(form.has('award'))delta=amount(form.get('award'));
  if(delta<=0 || delta%100!==0)throw new LoyaltyError('Укажите положительное целое количество бонусов.');
 }
 if(Number(a.balance)+delta<Number(a.reserved))throw new LoyaltyError('Корректировка затрагивает резерв. Сначала обработайте незавершённые заявки.');
 await tx`UPDATE public.loyalty_accounts SET balance=balance+${delta} WHERE user_id=${id}`;
 await event(tx,id,actor.userId,mode,reason,delta,0,orderId,reference,key,{paid:mode==='purchase'?value:null,percent:rate,equipment,suggested:mode==='purchase'?Number(BigInt(value)*BigInt(rate)/BigInt(10000))*100:null,manual:mode==='purchase'&&form.has('award')});
 });
 }); }
export async function processOrder(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),id=uuid(field(form,'orderId')),decision=field(form,'decision'),note=field(form,'note');
 if(!['confirmed','rejected','refunded'].includes(decision))throw new LoyaltyError('Некорректное действие.');
 if(decision==='refunded'&&actor.role!=='admin')throw new LoyaltyError('Возврат доступен администратору.');
 await loyaltyDb(async tx=>{
 const [owner]=await tx`SELECT user_id FROM public.loyalty_orders WHERE id=${id}`;if(!owner)throw new LoyaltyError('Заявка не найдена.');
 const a=await lockAccount(tx,owner.user_id);
 const [o]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${id} FOR UPDATE`;
 if(o.status===decision)return;
 if(String(o.revision)!==form.get('revision'))throw new LoyaltyError('Заявка изменена. Обновите страницу.');
 if(decision==='confirmed' && needsPricing(o.items as QuoteItem[]) && Number(o.bonus)>0)throw new LoyaltyError('Для списания бонусов укажите итоговые цены или обнулите списание. Принять заявку без бонусов можно с ценой по запросу.');
 if(decision==='refunded'?o.status!=='confirmed':!['pending','awaiting_customer'].includes(o.status))throw new LoyaltyError('Заявка уже обработана. Обновите страницу.');

 if(decision==='confirmed'&&a.status!=='approved')throw new LoyaltyError('Участие клиента не подтверждено или приостановлено.');
 const bonus=Number(o.bonus);
 if(decision==='confirmed'&&bonus>0){
  const [settings]=await tx`SELECT enabled FROM public.loyalty_settings WHERE id=true FOR SHARE`;
  if(!settings?.enabled)throw new LoyaltyError('Бонусная программа выключена. Включите её или сохраните заявку без списания бонусов.');
 }
 let earned=0;
 if(decision==='refunded') {
  const [award]=await tx`SELECT coalesce(sum(amount),0)::text AS total FROM public.loyalty_events WHERE order_id=${id} AND kind='purchase'`;
  earned=Number(award.total);
 }
 const delta=decision==='confirmed'?-bonus:decision==='refunded'?bonus-earned:0,reserve=decision==='refunded'?0:-bonus;
 if(Number(a.balance)+delta<Number(a.reserved)+reserve)throw new LoyaltyError('Начисленные за покупку бонусы уже использованы или зарезервированы. Сначала урегулируйте баланс и резерв, затем повторите возврат.');
 await tx`UPDATE public.loyalty_accounts SET balance=balance+${delta},reserved=reserved+${reserve} WHERE user_id=${owner.user_id}`;
 await tx`UPDATE public.loyalty_orders SET status=${decision},manager_note=${note},updated_at=now() WHERE id=${id}`;
 await event(tx,owner.user_id,actor.userId,decision,note,delta,reserve,id,null,null,{returnedBonus:decision==='refunded'?bonus:0,reversedAward:earned});
 });
 }); }

export async function reviseOrder(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),id=uuid(field(form,'orderId')),note=field(form,'note');
 await loyaltyDb(async tx=>{
  const [owner]=await tx`SELECT user_id FROM public.loyalty_orders WHERE id=${id}`;
  if(!owner)throw new LoyaltyError('Заявка не найдена.');
  const account=await lockAccount(tx,owner.user_id);
  const [order]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${id} FOR UPDATE`;
  if(!['pending','awaiting_customer','confirmed'].includes(order.status) || String(order.revision)!==form.get('revision'))throw new LoyaltyError('Заявка изменена или уже обработана. Обновите страницу.');
  if(account.status!=='approved')throw new LoyaltyError('Участие клиента приостановлено.');
  let items:QuoteItem[];
  try { items=revisedItems(order.items as QuoteItem[],form.getAll('quantity').map(String),form.getAll('price').map(String)); }
  catch(e){throw new LoyaltyError(e instanceof Error?e.message:'Проверьте позиции.');}
  const [settings]=await tx`SELECT * FROM public.loyalty_settings WHERE id=true FOR SHARE`;
  items=items.map(item=>({...item,eligible:item.kind!=='coffee' && Boolean(settings.enabled) && settings.eligible_kinds.includes(item.kind) && !settings.excluded_keys.includes(`${item.kind}:${item.slug}`)}));
  const subtotal=items.reduce((n,x)=>n+x.price*x.quantity,0),eligibleTotal=items.reduce((n,x)=>n+(x.eligible?x.price*x.quantity:0),0);
  const confirmed=order.status==='confirmed';
  const maximum=settings.enabled && !needsPricing(items)?maximumSpend(Number(account.balance)+(confirmed?Number(order.bonus):0),Number(account.reserved)-(confirmed?0:Number(order.bonus)),eligibleTotal,subtotal,Number(order.spend_percent)):0;
  const bonus=amount(form.get('bonus'));
  if(bonus>maximum)throw new LoyaltyError(`Можно списать не более ${maximum/100} ₸. Проверьте баланс, лимит и цены. Для заявки с неизвестной ценой оставьте 0.`);
  const reserveDelta=confirmed?0:bonus-Number(order.bonus);
  const balanceDelta=confirmed?Number(order.bonus)-bonus:0;
  await tx`UPDATE public.loyalty_accounts SET reserved=reserved+${reserveDelta},balance=balance+${balanceDelta} WHERE user_id=${owner.user_id}`;
  await tx`UPDATE public.loyalty_orders SET items=${tx.json(items)},subtotal=${subtotal},eligible_total=${eligibleTotal},bonus=${bonus},status=${confirmed?'confirmed':'pending'},revision=revision+1,manager_note=${note},updated_at=now() WHERE id=${id}`;
  await event(tx,owner.user_id,actor.userId,'revision',note,balanceDelta,reserveDelta,id,null,null,{before:{items:order.items,subtotal:String(order.subtotal),bonus:String(order.bonus)},after:{items,subtotal,bonus},revision:Number(order.revision)+1});
 });
 }); }

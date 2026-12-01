'use server';
import { revalidatePath } from 'next/cache';
import { loyaltyDb } from '@/lib/loyalty/database';
import { customerId, lockAccount, quoteCart, event, LoyaltyError, field, amount, uuid } from '@/lib/loyalty/service';
import { parseSelections, type ActionState } from '@/lib/loyalty/model';
import { getEquipmentRate } from '@/lib/halyk-rate';
function refresh() { revalidatePath('/account'); revalidatePath('/account/partner'); revalidatePath('/staff/loyalty'); }
async function safely(run:()=>Promise<ActionState>):Promise<ActionState> {
 try { return await run(); } catch(e) { return {error:e instanceof LoyaltyError?e.message:'Не удалось выполнить операцию. Обновите страницу и проверьте результат перед повтором.'}; }
}
export async function applyForProgram(_:ActionState,form:FormData) { return safely(async()=>{
 const id=await customerId(); const key=uuid(field(form,'key'));
 await loyaltyDb(async tx=>{
  const [profile]=await tx`SELECT * FROM public.customer_profiles WHERE user_id=${id}`;
  if(!profile || profile.account_type!=='business') throw new LoyaltyError('Сохраните в профиле данные компании, БИН и контактный телефон.');
  const rows=await tx`INSERT INTO public.loyalty_accounts(user_id,company_name,bin) VALUES(${id},${profile.company_name},${profile.bin}) ON CONFLICT DO NOTHING RETURNING user_id`;
  if(rows.length) await event(tx,id,id,'application','Заявка на подключение программы',0,0,null,null,key);
 }); refresh(); return {success:'Заявка передана менеджеру.'};
 }); }
export async function calculateOrder(_:ActionState,form:FormData) { return safely(async()=>{
 const id=await customerId(); let selection;
 try{selection=parseSelections(field(form,'lines',50000));}catch{throw new LoyaltyError('Проверьте состав корзины.');}
 const rate=selection.some(x=>x.kind==='equipment')?await getEquipmentRate():null;
 const quote=await loyaltyDb(tx=>quoteCart(tx,id,selection,rate)); return {quote};
 }); }
export async function submitPartnerOrder(_:ActionState,form:FormData) { return safely(async()=>{
 const id=await customerId(), key=uuid(field(form,'key')),city=field(form,'city');
 if(!['astana','almaty'].includes(city)) throw new LoyaltyError('Выберите город.');
 const note=String(form.get('note')??'').trim(); if(note.length>2000) throw new LoyaltyError('Комментарий слишком длинный.');
 let selection; try{selection=parseSelections(field(form,'lines',50000));}catch{throw new LoyaltyError('Проверьте состав корзины.');}
 const spend=amount(form.get('bonus'));
 const rate=selection.some(x=>x.kind==='equipment')?await getEquipmentRate():null;
 const orderId=await loyaltyDb(async tx=>{
  await lockAccount(tx,id);
  const [existing]=await tx`SELECT id FROM public.loyalty_orders WHERE user_id=${id} AND request_key=${key}`;
  if(existing) return existing.id as string;
  const quote=await quoteCart(tx,id,selection,rate);
  if(quote.fingerprint!==form.get('fingerprint')) throw new LoyaltyError('Цены или условия изменились. Рассчитайте заказ заново.');
  if(spend>quote.maximum) throw new LoyaltyError('Недостаточно доступных бонусов или превышен лимит. Рассчитайте заказ заново.');
  const [profile]=await tx`SELECT p.full_name,p.phone,a.company_name,a.bin FROM public.customer_profiles p JOIN public.loyalty_accounts a ON a.user_id=p.user_id WHERE p.user_id=${id}`;
  if(!profile?.full_name || !profile.phone) throw new LoyaltyError('Заполните контактные данные в профиле.');
  const [order]=await tx`INSERT INTO public.loyalty_orders(user_id,request_key,city,contact,items,subtotal,eligible_total,spend_percent,bonus,note)
   VALUES(${id},${key},${city},${tx.json(profile)},${tx.json(quote.items)},${quote.subtotal},${quote.eligibleTotal},${quote.percent},${spend},${note}) RETURNING id`;
  await tx`UPDATE public.loyalty_accounts SET reserved=reserved+${spend} WHERE user_id=${id}`;
  await event(tx,id,id,'reserve','Резерв бонусов по заявке',0,spend,order.id);
  return order.id as string;
 }); refresh(); return {orderId,success:'Заявка сохранена. Менеджер свяжется с вами для подтверждения и оплаты остатка.'};
 }); }
export async function cancelPartnerOrder(_:ActionState,form:FormData) { return safely(async()=>{
 const id=await customerId(),orderId=uuid(field(form,'orderId'));
 await loyaltyDb(async tx=>{
  await lockAccount(tx,id);
  const [o]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${orderId} AND user_id=${id} FOR UPDATE`;
  if(!o) throw new LoyaltyError('Заявка не найдена.');
  if(o.status==='cancelled') return;
  if(o.status!=='pending') throw new LoyaltyError('Свяжитесь с менеджером для отмены подтверждённого заказа.');
  await tx`UPDATE public.loyalty_orders SET status='cancelled',updated_at=now() WHERE id=${orderId}`;
  await tx`UPDATE public.loyalty_accounts SET reserved=reserved-${o.bonus} WHERE user_id=${id}`;
  await event(tx,id,id,'cancel','Клиент отменил заявку',0,-Number(o.bonus),orderId);
 }); refresh(); return {success:'Заявка отменена, резерв освобождён.'};
 }); }

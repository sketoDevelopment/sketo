'use server';
import { revalidatePath } from 'next/cache';
import { loyaltyDb } from '@/lib/loyalty/database';
import { customerId, loadCartProducts, lockAccount, quoteCart, event, LoyaltyError, field, amount, uuid } from '@/lib/loyalty/service';
import { needsPricing, maximumSpend, type QuoteItem, parseSelections, type ActionState } from '@/lib/loyalty/model';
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
 const comment=String(form.get('note')??'').trim(); if(comment.length>2000) throw new LoyaltyError('Комментарий слишком длинный.');
 const note=[form.get('useBonus')==='on'?'Клиент хочет использовать бонусы; сумму согласовать напрямую.':'',comment].filter(Boolean).join('\n');
 let selection; try{selection=parseSelections(field(form,'lines',50000));}catch{throw new LoyaltyError('Проверьте состав корзины.');}
 const spend=0; // Bonus spending is agreed and entered by the administrator later.
 const rate=selection.some(x=>x.kind==='equipment')?await getEquipmentRate():null;
 const orderId=await loyaltyDb(async tx=>{
  const catalog=await loadCartProducts(tx,selection);
  await lockAccount(tx,id);
  const [existing]=await tx`SELECT id FROM public.loyalty_orders WHERE user_id=${id} AND request_key=${key}`;
  if(existing) return existing.id as string;
  const quote=await quoteCart(tx,id,selection,rate,catalog);
  if(spend>quote.maximum) throw new LoyaltyError('Недостаточно доступных бонусов или превышен лимит. Рассчитайте заказ заново.');
  const [profile]=await tx`SELECT p.full_name,p.phone,p.company_name,p.bin FROM public.customer_profiles p JOIN public.loyalty_accounts a ON a.user_id=p.user_id WHERE p.user_id=${id}`;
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
  if(!['pending','awaiting_customer'].includes(o.status)) throw new LoyaltyError('Свяжитесь с менеджером для отмены подтверждённого заказа.');
  await tx`UPDATE public.loyalty_orders SET status='cancelled',updated_at=now() WHERE id=${orderId}`;
  await tx`UPDATE public.loyalty_accounts SET reserved=reserved-${o.bonus} WHERE user_id=${id}`;
  await event(tx,id,id,'cancel','Клиент отменил заявку',0,-Number(o.bonus),orderId);
 }); refresh(); return {success:'Заявка отменена, резерв освобождён.'};
 }); }

export async function acceptRevisedOrder(_:ActionState,form:FormData) { return safely(async()=>{
 const userId=await customerId(),id=uuid(field(form,'orderId'));
 const requestedBonus=amount(form.get('bonus'));
 await loyaltyDb(async tx=>{
  const account=await lockAccount(tx,userId);
  const [order]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${id} AND user_id=${userId} FOR UPDATE`;
  if(!order)throw new LoyaltyError('Заявка не найдена.');
  if(order.status==='confirmed' && String(order.revision)===form.get('revision'))return;
  if(order.status!=='awaiting_customer'||String(order.revision)!==form.get('revision'))throw new LoyaltyError('Заказ изменился. Обновите страницу и проверьте новую версию.');
  if(account.status!=='approved'||needsPricing(order.items as QuoteItem[]))throw new LoyaltyError('Заказ пока нельзя подтвердить. Свяжитесь с менеджером.');
  const [settings]=await tx`SELECT enabled FROM public.loyalty_settings WHERE id=true FOR SHARE`;
  const maximum=settings?.enabled?maximumSpend(Number(account.balance),Number(account.reserved)-Number(order.bonus),Number(order.eligible_total),Number(order.subtotal),Number(order.spend_percent)):0;
  if(requestedBonus>maximum)throw new LoyaltyError('Недостаточно бонусов или превышен лимит. Уменьшите сумму списания.');
  await tx`UPDATE public.loyalty_accounts SET reserved=reserved-${order.bonus},balance=balance-${requestedBonus} WHERE user_id=${userId}`;
  await tx`UPDATE public.loyalty_orders SET status='confirmed',bonus=${requestedBonus},updated_at=now() WHERE id=${id}`;
  await event(tx,userId,userId,'confirmed','Клиент подтвердил изменённый заказ',-requestedBonus,-Number(order.bonus),id,null,null,{revision:order.revision});
 });refresh();return {success:'Заказ подтверждён. Доплату и отгрузку согласуйте с менеджером.'};
 }); }

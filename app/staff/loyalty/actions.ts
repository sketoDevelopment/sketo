'use server';
import { revalidatePath } from 'next/cache';
import { requireStaff,requireAdmin } from '@/lib/staff-auth';
import { loyaltyDb } from '@/lib/loyalty/database';
import { lockAccount,event,LoyaltyError,field,amount,uuid } from '@/lib/loyalty/service';
import type { ActionState } from '@/lib/loyalty/model';
async function run(work:()=>Promise<void>):Promise<ActionState> {
 try { await work(); revalidatePath('/staff/loyalty');revalidatePath('/account/partner');return {success:'Сохранено.'}; }
 catch(e) { return {error:e instanceof LoyaltyError?e.message:'Не удалось сохранить. Обновите страницу и проверьте результат перед повтором.'}; }
}
export async function updateEnrollment(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireStaff(),id=uuid(field(form,'userId')),status=field(form,'status'),reason=field(form,'reason');
 if(!['approved','rejected','suspended'].includes(status))throw new LoyaltyError('Некорректный статус.');
 await loyaltyDb(async tx=>{const a=await lockAccount(tx,id);if(a.status===status)return;
 await tx`UPDATE public.loyalty_accounts SET status=${status} WHERE user_id=${id}`;
 await event(tx,id,actor.userId,'enrollment',reason,0,0,null,null,null,{from:a.status,to:status});});
 }); }
export async function updateSettings(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireAdmin(),earn=Number(form.get('earn')),spend=Number(form.get('spend')),enabled=form.get('enabled')==='on';
 if(!Number.isInteger(earn)||earn<0||earn>100||!Number.isInteger(spend)||spend<1||spend>99)throw new LoyaltyError('Начисление: 0–100%. Списание: 1–99%.');
 const kinds=form.getAll('kinds').map(String);if(!kinds.every(k=>['accessory','coffee','equipment'].includes(k)))throw new LoyaltyError('Некорректный ассортимент.');
 const excluded=form.getAll('excluded').map(String);
 if(excluded.length>500||!excluded.every(k=>/^(accessory|coffee|equipment):[a-z0-9-]{1,200}$/.test(k)))throw new LoyaltyError('Исключения: accessory:slug, coffee:slug или equipment:slug, по одному на строку.');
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
 await loyaltyDb(async tx=>{
 const a=await lockAccount(tx,id);
 const [existing]=await tx`SELECT id FROM public.loyalty_events WHERE request_key=${key}`;if(existing)return;
 let delta=value,rate=0;
 if(mode==='purchase') {
  if(a.status!=='approved'||value<0)throw new LoyaltyError('Начисление доступно подтверждённому партнёру.');
  const [settings]=await tx`SELECT * FROM public.loyalty_settings WHERE id=true FOR SHARE`;
  if(!settings.enabled||settings.earn_percent<=0)throw new LoyaltyError('Сначала включите программу и настройте процент начисления.');
  const [duplicate]=await tx`SELECT id FROM public.loyalty_events WHERE reference=${reference}`;
  if(duplicate)throw new LoyaltyError('По этому документу бонусы уже начислены.');
  rate=settings.earn_percent;delta=Number(BigInt(value)*BigInt(rate)/BigInt(10000))*100;
  if(!delta)throw new LoyaltyError('Сумма начисления меньше одного бонуса.');
 }
 if(Number(a.balance)+delta<Number(a.reserved))throw new LoyaltyError('Корректировка затрагивает резерв. Сначала обработайте незавершённые заявки.');
 await tx`UPDATE public.loyalty_accounts SET balance=balance+${delta} WHERE user_id=${id}`;
 await event(tx,id,actor.userId,mode,reason,delta,0,null,reference,key,{paid:mode==='purchase'?value:null,percent:rate,equipment});
 });
 }); }
export async function processOrder(_:ActionState,form:FormData) { return run(async()=>{
 const actor=await requireStaff(),id=uuid(field(form,'orderId')),decision=field(form,'decision'),note=field(form,'note');
 if(!['confirmed','rejected','refunded'].includes(decision))throw new LoyaltyError('Некорректное действие.');
 if(decision==='refunded'&&actor.role!=='admin')throw new LoyaltyError('Возврат доступен администратору.');
 await loyaltyDb(async tx=>{
 const [owner]=await tx`SELECT user_id FROM public.loyalty_orders WHERE id=${id}`;if(!owner)throw new LoyaltyError('Заявка не найдена.');
 const a=await lockAccount(tx,owner.user_id);
 const [o]=await tx`SELECT * FROM public.loyalty_orders WHERE id=${id} FOR UPDATE`;
 if(o.status===decision)return;
 if(decision==='refunded'?o.status!=='confirmed':o.status!=='pending')throw new LoyaltyError('Заявка уже обработана. Обновите страницу.');
 if(decision==='confirmed'&&a.status!=='approved')throw new LoyaltyError('Участие клиента не подтверждено или приостановлено.');
 const bonus=Number(o.bonus),delta=decision==='confirmed'?-bonus:decision==='refunded'?bonus:0,reserve=decision==='refunded'?0:-bonus;
 await tx`UPDATE public.loyalty_accounts SET balance=balance+${delta},reserved=reserved+${reserve} WHERE user_id=${owner.user_id}`;
 await tx`UPDATE public.loyalty_orders SET status=${decision},manager_note=${note},updated_at=now() WHERE id=${id}`;
 await event(tx,owner.user_id,actor.userId,decision,note,delta,reserve,id);
 });
 }); }

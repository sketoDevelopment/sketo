import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import AccountShell from '../AccountShell';
import { createClient } from '@/lib/supabase/server';
import { loyaltyDb } from '@/lib/loyalty/database';
import { money,statusLabel,type QuoteItem } from '@/lib/loyalty/model';
import ActionForm from './ActionForm';
import { applyForProgram,cancelPartnerOrder } from './actions';
import styles from './partner.module.css';
export const metadata={title:'Кабинет партнёра — Sketo',robots:{index:false,follow:false}};
export default async function PartnerPage() {
 const client=await createClient(); const {data:{user}}=await client.auth.getUser(); if(!user) redirect('/account/login');
 const data=await loyaltyDb(async tx=>{
  const [account]=await tx`SELECT * FROM public.loyalty_accounts WHERE user_id=${user.id}`;
  const [settings]=await tx`SELECT enabled,spend_percent,earn_percent FROM public.loyalty_settings WHERE id=true`;
  const orders=await tx`SELECT * FROM public.loyalty_orders WHERE user_id=${user.id} ORDER BY created_at DESC LIMIT 100`;
  const history=await tx`SELECT kind,amount,reserved_delta,reason,created_at FROM public.loyalty_events WHERE user_id=${user.id} ORDER BY created_at DESC LIMIT 100`;
  return {account,settings,orders,history};
 });
 const {account,settings,orders,history}=data;
 return <AccountShell><main className={styles.page}><nav className={styles.nav}><Link href="/b2b">← B2B</Link><Link href="/account">Профиль и контакты</Link></nav><h1>Кабинет партнёра</h1>
 {!account?<section className={styles.section}><h2>Бонусная программа Sketo</h2><p>Укажите данные компании в профиле и подайте заявку. Доступ к программе открывает менеджер.</p><ActionForm action={applyForProgram} label="Подать заявку"><input type="hidden" name="key" value={randomUUID()}/></ActionForm></section>:<>
 <p>Статус участия: {statusLabel[account.status]}</p>
 <div className={styles.stats}><div>Доступно<strong>{money(Number(account.balance)-Number(account.reserved))}</strong></div><div>В резерве<strong>{money(account.reserved)}</strong></div><div>Общий баланс<strong>{money(account.balance)}</strong></div></div>
 {account.status==='approved'&&settings.enabled?<><p>Бонусами можно оплатить до {settings.spend_percent}% стоимости участвующих товаров. Остаток оплачивается в тенге после согласования с менеджером. 1 бонус = 1 ₸.</p><p className={styles.note}>При подаче заявки бонусы резервируются, при подтверждении списываются. Отмена заявки освобождает резерв.</p><Link className={styles.button} href="/account/partner/order">Оформить заказ из корзины ↗</Link></>:<p>Оформление бонусных заявок станет доступно после подтверждения участия и запуска программы.</p>}
 <section className={styles.section}><h2>Заявки</h2>{!orders.length&&<p>Заявок пока нет.</p>}{orders.map(o=><article key={o.id} className={styles.order}><h3>№ {o.id.slice(0,8)} · {statusLabel[o.status]}</h3><p>{new Date(o.created_at).toLocaleDateString('ru-RU',{timeZone:'Asia/Almaty'})} · {o.city==='astana'?'Астана':'Алматы'}</p><ul>{(o.items as QuoteItem[]).map((x,i)=><li key={i}>{x.name} {x.detail} · {x.quantity} × {money(x.price)}</li>)}</ul><p>Сумма: {money(o.subtotal)} · Бонусы: {money(o.bonus)} · Доплата: {money(Number(o.subtotal)-Number(o.bonus))}</p>{o.manager_note&&<p>Менеджер: {o.manager_note}</p>}{o.status==='pending'&&<ActionForm action={cancelPartnerOrder} label="Отменить заявку"><input type="hidden" name="orderId" value={o.id}/></ActionForm>}</article>)}</section>
 <section className={styles.section}><h2>История бонусов</h2><p className={styles.note}>Последние 100 операций. Резерв не уменьшает общий баланс.</p><div className={styles.scroll}><table className={styles.table}><thead><tr><th>Дата</th><th>Операция</th><th>Баланс</th><th>Резерв</th></tr></thead><tbody>{history.map((e,i)=><tr key={i}><td>{new Date(e.created_at).toLocaleDateString('ru-RU',{timeZone:'Asia/Almaty'})}</td><td>{e.reason}</td><td>{money(e.amount)}</td><td>{money(e.reserved_delta)}</td></tr>)}</tbody></table></div></section>
 </>}
 </main></AccountShell>;
}

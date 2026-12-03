import Link from 'next/link';
import { WholesaleNotice } from '../AccountInformation';
import PartnerText, { PartnerDate, PartnerCity } from './PartnerText';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { loyaltyDb } from '@/lib/loyalty/database';
import { money,itemPrice,needsPricing,statusLabel,type QuoteItem } from '@/lib/loyalty/model';
import ActionForm from './ActionForm';
import { applyForProgram,cancelPartnerOrder } from './actions';
import styles from './partner.module.css';
export default async function PartnerContent() {
 const client=await createClient(); const {data:{user}}=await client.auth.getUser(); if(!user) redirect('/account/login');
 const data=await loyaltyDb(async tx=>{
  const [account]=await tx`SELECT * FROM public.loyalty_accounts WHERE user_id=${user.id}`;
  const [settings]=await tx`SELECT enabled,spend_percent,earn_percent FROM public.loyalty_settings WHERE id=true`;
  const orders=await tx`SELECT * FROM public.loyalty_orders WHERE user_id=${user.id} ORDER BY created_at DESC LIMIT 100`;
  const history=await tx`SELECT kind,amount,reserved_delta,reason,created_at FROM public.loyalty_events WHERE user_id=${user.id} ORDER BY created_at DESC LIMIT 100`;
  return {account,settings,orders,history};
 });
 const {account,settings,orders,history}=data;
 return <div className={styles.embedded}><WholesaleNotice/>
 {!account?<section className={styles.section}><h2><PartnerText>Бонусная программа Sketo</PartnerText></h2><p><PartnerText>Укажите данные компании в профиле и подайте заявку. Доступ к программе открывает менеджер.</PartnerText></p><ActionForm localized action={applyForProgram} label="Подать заявку"><input type="hidden" name="key" value={randomUUID()}/></ActionForm></section>:<>
 <div className={styles.membershipStatus}><span><PartnerText>Статус участия:</PartnerText></span><span className={styles.membershipBadge} data-status={account.status}><PartnerText>{statusLabel[account.status]}</PartnerText></span></div>
 <div className={`${styles.stats} ${styles.balanceCards}`}><div><span><PartnerText>Доступно</PartnerText></span><strong>{money(Number(account.balance)-Number(account.reserved))}</strong></div><div><span><PartnerText>В резерве</PartnerText></span><strong>{money(account.reserved)}</strong></div><div><span><PartnerText>Общий баланс</PartnerText></span><strong>{money(account.balance)}</strong></div></div>
 {account.status==='approved'?<>{settings.enabled?<p><PartnerText>Бонусами можно оплатить до</PartnerText> {settings.spend_percent}<PartnerText>% стоимости участвующих товаров. Остаток оплачивается в тенге после согласования с менеджером. 1 бонус = 1 ₸.</PartnerText></p>:<p><PartnerText>Бонусы временно недоступны. Вы можете отправить заказ без списания бонусов.</PartnerText></p>}<p className={styles.note}><PartnerText>Отправьте заявку и согласуйте цены, оплату и использование бонусов с менеджером в WhatsApp. Возвращаться на сайт для подтверждения не нужно.</PartnerText></p><Link className={styles.button} href="/account/partner/order"><PartnerText>Оформить заказ из корзины ↗</PartnerText></Link></>:<p><PartnerText>Оформление бонусных заявок станет доступно после подтверждения участия и запуска программы.</PartnerText></p>}
 <section className={`${styles.section} ${styles.ordersSection}`}><h2><PartnerText>Заявки</PartnerText></h2>{!orders.length&&<p><PartnerText>Заявок пока нет.</PartnerText></p>}{orders.map(o=><article key={o.id} className={styles.order}><h3>№ {o.id.slice(0,8)} · <PartnerText>{statusLabel[o.status]}</PartnerText></h3><p><PartnerDate value={o.created_at}/> · <PartnerCity city={o.city}/></p><ul>{(o.items as QuoteItem[]).map((x,i)=><li key={i}>{x.name} {x.detail} · {x.quantity} × <PartnerText>{itemPrice(x)}</PartnerText></li>)}</ul><p><PartnerText>{needsPricing(o.items as QuoteItem[])?"Известная часть суммы:":"Сумма:"}</PartnerText> {money(o.subtotal)} · <PartnerText>Бонусы:</PartnerText> {money(o.bonus)} · <PartnerText>Доплата:</PartnerText> <PartnerText>{needsPricing(o.items as QuoteItem[])?"После согласования":money(Number(o.subtotal)-Number(o.bonus))}</PartnerText></p>{o.manager_note&&<p><PartnerText>Менеджер:</PartnerText> {o.manager_note}</p>}{['pending','awaiting_customer'].includes(o.status)&&<ActionForm localized action={cancelPartnerOrder} label="Отменить заявку"><input type="hidden" name="orderId" value={o.id}/></ActionForm>}</article>)}</section>
 <section className={styles.section}><h2><PartnerText>История бонусов</PartnerText></h2><p className={styles.note}><PartnerText>Последние 100 операций. Резерв не уменьшает общий баланс.</PartnerText></p><div className={styles.scroll}><table className={styles.table}><thead><tr><th><PartnerText>Дата</PartnerText></th><th><PartnerText>Операция</PartnerText></th><th><PartnerText>Баланс</PartnerText></th><th><PartnerText>Резерв</PartnerText></th></tr></thead><tbody>{history.map((e,i)=><tr key={i}><td><PartnerDate value={e.created_at}/></td><td><PartnerText>{e.reason}</PartnerText></td><td>{money(e.amount)}</td><td>{money(e.reserved_delta)}</td></tr>)}</tbody></table></div></section>
 </>}
 </div>;
}

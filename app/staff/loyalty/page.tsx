import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/staff-auth';
import { loyaltyDb } from '@/lib/loyalty/database';
import { money,needsPricing,statusLabel,type QuoteItem } from '@/lib/loyalty/model';
import ActionForm from '@/app/account/partner/ActionForm';
import { updateEnrollment,updateSettings,adjustBalance } from './actions';
import styles from './loyalty.module.css';
import OrderRevision from './OrderRevision';
import OrderSummary from './OrderSummary';
import OrderDecision from './OrderDecision';
import PurchaseBonusForm from './PurchaseBonusForm';
import LoyaltySelect from './LoyaltySelect';
export const metadata={title:'Партнёры и бонусы — Sketo'};
export default async function LoyaltyStaffPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const params=await searchParams;
 const pageNumber=(value:string|string[]|undefined)=>typeof value==='string' && /^\d{1,6}$/.test(value)?Math.max(1,Number(value)):1;
 const partnersPage=pageNumber(params.partnersPage),ordersPage=pageNumber(params.ordersPage),pageSize=25;
 const pageHref=(kind:string,page:number)=>`?partnersPage=${kind==='partners'?page:partnersPage}&ordersPage=${kind==='orders'?page:ordersPage}#${kind}`;
 const pagination=(kind:string,page:number,total:number)=><nav aria-label={kind==='partners'?'Страницы партнёров':'Страницы заказов'} className={styles.pagination}>{page>1&&<Link href={pageHref(kind,page-1)}>← Назад</Link>}<span>Страница {page} · Всего {total}</span>{page*pageSize<total&&<Link href={pageHref(kind,page+1)}>Далее →</Link>}</nav>;
 const actor=await requireStaff();
 if(actor.role!=='admin') redirect('/staff');
 const {settings,accounts,orders,history,catalog,counts}=await loyaltyDb(async tx=>{
  const [[settings], accounts, orders, history, catalog, [counts]] = await Promise.all([
    tx`SELECT * FROM public.loyalty_settings WHERE id=true`,
    tx`SELECT a.*,p.full_name,p.phone,coalesce(p.company_name,a.company_name) AS company_name,coalesce(p.bin,a.bin) AS bin FROM public.loyalty_accounts a LEFT JOIN public.customer_profiles p ON p.user_id=a.user_id ORDER BY (a.status='pending') DESC,a.created_at DESC,a.user_id LIMIT ${pageSize} OFFSET ${(partnersPage-1)*pageSize}`,
    tx`SELECT o.*,EXISTS(SELECT 1 FROM public.loyalty_events e WHERE e.order_id=o.id AND e.kind='purchase') AS bonus_awarded FROM public.loyalty_orders o ORDER BY (status IN ('pending','awaiting_customer')) DESC,created_at DESC,id LIMIT ${pageSize} OFFSET ${(ordersPage-1)*pageSize}`,
    tx`SELECT e.*,a.company_name FROM public.loyalty_events e LEFT JOIN public.loyalty_accounts a ON a.user_id=e.user_id ORDER BY e.created_at DESC LIMIT 100`,
    tx`SELECT 'accessory' kind,slug,name FROM public.accessory_products WHERE editorial_state='published' UNION ALL SELECT type::text kind,slug,coalesce(name,slug) name FROM public.products WHERE editorial_state='published' AND type='equipment' ORDER BY kind,name`,
    tx`SELECT (SELECT count(*) FROM public.loyalty_accounts)::int AS accounts,(SELECT count(*) FROM public.loyalty_accounts WHERE status='pending')::int AS pending_accounts,(SELECT count(*) FROM public.loyalty_orders)::int AS orders,(SELECT count(*) FROM public.loyalty_orders WHERE status IN ('pending','awaiting_customer'))::int AS pending_orders`,
  ]);
  return {settings,accounts,orders,history,catalog,counts};
 });
 const pendingAccounts = Number(counts.pending_accounts);
 const pendingOrders = Number(counts.pending_orders);
 return <main className={styles.page}>
 <header className={styles.hero}><p className={styles.eyebrow}>B2B / управление программой</p><h1>Партнёры и бонусы</h1><p>Проверяйте заявки, управляйте участием и отслеживайте движение бонусов.</p></header>
 <nav className={styles.overview} aria-label="Разделы программы">
 <a href="#partners" data-attention={pendingAccounts>0}><span>Заявки на подключение</span><strong>{pendingAccounts}</strong><small>{pendingAccounts?'Ожидают решения ↗':'На рассмотрении заявок нет ↗'}</small></a>
 <a href="#orders" data-attention={pendingOrders>0}><span>Заказы на проверке</span><strong>{pendingOrders}</strong><small>Согласовать состав и списание ↗</small></a>
 <a href="#settings"><span>Условия программы</span><strong>{settings.enabled?'Активна':'Выключена'}</strong><small>Лимит оплаты бонусами {settings.spend_percent}% ↗</small></a>
 <a href="#history"><span>История</span><strong>{history.length}</strong><small>Последние операции ↗</small></a>
 </nav>

 <section id="partners" className={styles.section}><div className={styles.sectionHeader}><h2>Партнёры</h2><span>{counts.accounts} всего · {pendingAccounts} ожидают решения</span></div>{!accounts.length&&<p className={styles.empty}>Заявок на подключение пока нет.</p>}{accounts.map(a=><article className={styles.order} data-pending={a.status==='pending'} key={a.user_id}><header className={styles.cardHeader}><h3>{a.company_name}</h3><span className={styles.badge} data-pending={a.status==='pending'}>{a.status==='pending'?'Новая заявка · требует решения':statusLabel[a.status]}</span></header><p>БИН {a.bin} · {a.full_name} · {a.phone}</p><div className={styles.balances}><div><span>Доступно</span><strong>{money(Number(a.balance)-Number(a.reserved))}</strong></div><div><span>В резерве</span><strong>{money(a.reserved)}</strong></div><div><span>Общий баланс</span><strong>{money(a.balance)}</strong></div></div><ActionForm action={updateEnrollment} label={a.status==='pending'?"Сохранить решение":"Изменить участие"}><input type="hidden" name="userId" value={a.user_id}/><LoyaltySelect name="status" label="Решение по участию" defaultValue={a.status==='pending'?'approved':a.status} options={[{value:"approved",label:"Подключить"},{value:"rejected",label:"Отклонить"},{value:"suspended",label:"Приостановить"}]} /><label>Причина<input name="reason" required maxLength={2000}/></label></ActionForm>
 {actor.role==='admin'&&<details><summary>Начисление / корректировка</summary><p className={styles.note}>Для заявки сайта начисляйте бонусы в разделе «Заявки на товары», из карточки принятого заказа. Эта форма — только для отдельных покупок вне сайта после подтверждённой оплаты оборудования. Номер документа должен быть уникальным (например, Астана/счёт-123). Внесите фактически оплаченную сумму, исключив часть, покрытую бонусами.</p><PurchaseBonusForm userId={a.user_id} requestKey={randomUUID()} percent={Number(settings.earn_percent)}/><ActionForm lockOnSuccess action={adjustBalance} label="Внести корректировку"><input type="hidden" name="userId" value={a.user_id}/><input type="hidden" name="key" value={randomUUID()}/><input type="hidden" name="mode" value="adjustment"/><label>Изменение баланса, ₸ (минус — списать)<input name="amount" type="number" step="0.01" required/></label><label>Причина / документ<input name="reason" required maxLength={2000}/></label></ActionForm></details>}</article>)}{pagination("partners",partnersPage,Number(counts.accounts))}</section>
 <section id="orders" className={styles.section}><h2>Заявки на товары</h2><p className={styles.note}>Примите заявку и свяжитесь с клиентом в WhatsApp. Оплату и доставку согласуйте напрямую. Новые бонусы начисляйте отдельным действием после оплаты оборудования. Заявки показаны по 25 на странице, ожидающие — первыми.</p>{!orders.length&&<p className={styles.empty}>Заявок на товары пока нет.</p>}{orders.map(o=><article key={o.id} className={styles.order} data-pending={o.status==='pending'}><header className={styles.cardHeader}><h3>Заказ № {o.id.slice(0,8)}</h3><span className={styles.badge} data-pending={o.status==='pending'}>{statusLabel[o.status]}</span></header><OrderSummary contact={o.contact} city={o.city} createdAt={o.created_at} items={o.items as QuoteItem[]} subtotal={Number(o.subtotal)} bonus={Number(o.bonus)} note={o.note}/>
{o.manager_note&&<p>Комментарий менеджера: {o.manager_note}</p>}<a target="_blank" rel="noopener noreferrer" href={`https://wa.me/${String(o.contact.phone).replace(/\D/g,'')}?text=${encodeURIComponent(`Здравствуйте! По вашей заявке Sketo № ${o.id.slice(0,8)} хотим согласовать заказ.${o.status==='confirmed'&&!needsPricing(o.items as QuoteItem[])?` Доплата: ${money(Number(o.subtotal)-Number(o.bonus))}.`:''}`)}`}>Связаться с клиентом в WhatsApp ↗</a>{['pending','awaiting_customer','confirmed'].includes(o.status)&&<OrderRevision id={o.id} revision={o.revision} items={o.items as QuoteItem[]} bonus={Number(o.bonus)}/>}<OrderDecision id={o.id} revision={o.revision} status={o.status} bonus={Number(o.bonus)}/>{o.bonus_awarded&&<p className={styles.pricingNotice}>Бонусы за оплату этой заявки начислены. Операция сохранена в истории.</p>}{o.status==='confirmed'&&!o.bonus_awarded&&(o.items as QuoteItem[]).some(item=>item.kind==='equipment')&&<details><summary>Оплата получена — начислить бонусы</summary><PurchaseBonusForm userId={o.user_id} requestKey={randomUUID()} orderId={o.id} percent={Number(settings.earn_percent)} equipment={(o.items as QuoteItem[]).filter(item=>item.kind==='equipment').map(item=>item.name).join(', ').slice(0,500)}/></details>}</article>)}{pagination("orders",ordersPage,Number(counts.orders))}</section>
 <section id="settings" className={styles.section}>
 <div className={styles.sectionHeader}><h2>Условия программы</h2><span>Настройки для новых заявок</span></div>
 <p className={styles.note}>Уже созданные заявки сохраняют свои цены и лимит. Кофе можно добавить в общий заказ по розничной цене, без списания бонусов.</p>
 <div className={styles.settingsPanel}><ActionForm action={updateSettings} label="Сохранить условия">
 <label className={styles.programToggle}><input type="checkbox" name="enabled" defaultChecked={settings.enabled}/><span><strong>Бонусная программа</strong><small>Выключение блокирует начисление и новые списания, в том числе по ранее созданным заявкам. Возвраты остаются доступны.</small></span></label>
 <div className={styles.settingsGrid}>
 <div className={styles.settingCard}><span className={styles.eyebrow}>01 / Начисление</span><h3>Покупка оборудования</h3><p>Процент от фактически оплаченной суммы. Начисление выполняет администратор после оплаты.</p><label>Начислять, %<input type="number" name="earn" min="0" max="100" required defaultValue={settings.earn_percent}/></label><small>0% — начисление за покупку отключено.</small></div>
 <div className={styles.settingCard}><span className={styles.eyebrow}>02 / Использование</span><h3>Оплата бонусами</h3><p>Максимальная доля стоимости участвующих товаров, которую клиент может покрыть бонусами.</p><label>Лимит оплаты, %<input type="number" name="spend" min="1" max="99" required defaultValue={settings.spend_percent}/></label><small>От 1 до 99%. Остаток оплачивается деньгами.</small></div>
 </div>
 <div className={styles.categorySettings}><h3>На какие товары можно списывать бонусы</h3><p>Выберите категории. Исключения для отдельных товаров можно задать ниже.</p><div className={styles.categoryOptions}>{[['accessory','Аксессуары'],['equipment','Оборудование']].map(([key,label])=><label key={key}><input type="checkbox" name="kinds" value={key} defaultChecked={settings.eligible_kinds.includes(key)}/><span>{label}</span></label>)}</div></div>
 <details className={styles.exclusions}><summary>Исключения по товарам · {settings.excluded_keys.length}</summary><p className={styles.note}>Отметьте товары, которые нельзя оплачивать бонусами, даже если их категория участвует.</p>{catalog.map(p=><label key={`${p.kind}:${p.slug}`}><input type="checkbox" name="excluded" value={`${p.kind}:${p.slug}`} defaultChecked={settings.excluded_keys.includes(`${p.kind}:${p.slug}`)}/>{p.name} · {p.kind==='accessory'?'Аксессуары':'Оборудование'}</label>)}</details>
 </ActionForm></div></section>
 <section id="history" className={styles.section}><h2>Последние 100 операций</h2><div className={styles.scroll}><table className={styles.table}><thead><tr><th>Дата / клиент</th><th>Основание</th><th>Баланс</th><th>Резерв</th></tr></thead><tbody>{history.map(e=><tr key={e.id}><td>{new Date(e.created_at).toLocaleString('ru-RU',{timeZone:'Asia/Almaty'})}<br/>{e.company_name}<br/><small>Сотрудник / клиент: {e.actor_id}</small></td><td>{e.reason}<br/>{e.reference}{e.metadata?.equipment&&<p>{e.metadata.equipment} · оплачено {money(e.metadata.paid)} · {e.metadata.percent}%</p>}</td><td>{money(e.amount)}</td><td>{money(e.reserved_delta)}</td></tr>)}</tbody></table></div></section>
 </main>;
}

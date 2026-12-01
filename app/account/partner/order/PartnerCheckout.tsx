'use client';
import { useActionState,useState } from 'react';
import Link from 'next/link';
import { useCartLines } from '@/app/cart/store';
import { initialState,money,type Quote } from '@/lib/loyalty/model';
import { calculateOrder,submitPartnerOrder } from '../actions';
import { orderCities } from '@/app/cart/cities';
import styles from '../partner.module.css';
export default function PartnerCheckout() {
 const cartLines=useCartLines();
 const lines=cartLines.filter(line=>line.kind!=='coffee');
 const hasCoffee=cartLines.some(line=>line.kind==='coffee');
 const selection=JSON.stringify(lines.map(({kind,slug,variantId,volumeId,quantity})=>({kind,slug,variantId,volumeId,quantity})));
 return <main className={styles.page}><Link href="/account?tab=partner">← Кабинет партнёра</Link><h1>Заказ с бонусами</h1><p>Контакты будут взяты из <Link href="/account">вашего профиля</Link>. Наличие и доставку подтвердит менеджер. При отправке резервируются только бонусы.</p>{hasCoffee&&<p className={styles.note}>Кофе не продаётся оптом и не включён в эту заявку. Он остаётся в обычной корзине для отдельного розничного заказа.</p>}{lines.length?<Calculation key={selection} selection={selection}/>:<p className={styles.note}>Добавьте <Link href="/accessories">аксессуары</Link> или <Link href="/equipment">оборудование</Link> в корзину.</p>}</main>;
}
function Calculation({selection}:{selection:string}) {
 const [state,action,pending]=useActionState(calculateOrder,initialState);
 return <><form action={action} className={styles.form}><input type="hidden" name="lines" value={selection}/><button type="submit" disabled={pending}>{pending?'Расчёт…':'Проверить цены и бонусы'}</button>{state.error&&<p role="alert">{state.error}</p>}</form>{state.quote&&<Submit key={JSON.stringify(state.quote)} quote={state.quote} selection={selection}/>}</>;
}
function Submit({quote,selection}:{quote:Quote;selection:string}) {
 const [state,action,pending]=useActionState(submitPartnerOrder,initialState);
 const [bonus,setBonus]=useState('0'); const [key]=useState(()=>crypto.randomUUID()); const [city,setCity]=useState<'astana'|'almaty'>('astana');
 if(state.orderId) return <section className={styles.section}><h2>Заявка № {state.orderId.slice(0,8)}</h2><p>{state.success}</p><p className={styles.note}>Заказ уже поступил в панель менеджера. При необходимости можно дополнительно написать в WhatsApp.</p><nav className={styles.nav}><Link href="/account?tab=partner">Мои заявки</Link><a href={`https://wa.me/${orderCities[city].phone}?text=${encodeURIComponent(`Здравствуйте! Моя заявка Sketo № ${state.orderId}. Прошу подтвердить заказ и доплату.`)}`} target="_blank" rel="noopener noreferrer">Связаться с менеджером ↗</a></nav></section>;
 return <section className={styles.section}><ul>{quote.items.map((x,i)=><li className={styles.order} key={i}>{x.name} · {x.detail} · {x.quantity} × {money(x.price)}{!x.eligible&&<p className={styles.note}>Не участвует в списании бонусов</p>}</li>)}</ul><p className={styles.note}>Доступно: {money(quote.available)}. Лимит — {quote.percent}% от участвующих товаров: можно использовать до {money(quote.maximum)}.</p>
 <form action={action} className={styles.form}><fieldset disabled={pending}><input type="hidden" name="lines" value={selection}/><input type="hidden" name="key" value={key}/><input type="hidden" name="fingerprint" value={quote.fingerprint}/><label>Город<select name="city" value={city} onChange={e=>setCity(e.target.value as 'astana'|'almaty')}><option value="astana">Астана</option><option value="almaty">Алматы</option></select></label><label>Использовать бонусы, ₸<input type="number" name="bonus" min="0" max={quote.maximum/100} step="0.01" required value={bonus} onChange={e=>setBonus(e.target.value)}/></label><label>Комментарий / доставка<textarea name="note" maxLength={2000}/></label></fieldset>
 <div className={styles.stats}><div>Стоимость<strong>{money(quote.subtotal)}</strong></div><div>Бонусы<strong>{money(Math.round(Number(bonus||0)*100))}</strong></div><div>Доплата<strong>{money(quote.subtotal-Math.round(Number(bonus||0)*100))}</strong></div></div>
 <button type="submit" disabled={pending}>{pending?'Отправка…':'Отправить заявку'}</button>{state.error&&<p role="alert">{state.error}</p>}</form></section>;
}

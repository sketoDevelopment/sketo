'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { useCartLines } from '@/app/cart/store';
import { initialState } from '@/lib/loyalty/model';
import { submitPartnerOrder } from '../actions';
import { CartItems } from '@/app/cart/CartProvider';
import usePersistentLanguage from '@/app/components/usePersistentLanguage';
import { orderCities } from '@/app/cart/cities';
import styles from '../partner.module.css';
import { orderCopy, translateOrderError } from './copy';

export default function PartnerCheckout() {
 const [language] = usePersistentLanguage();
 const t = orderCopy[language];
 const lines = useCartLines();
 const [state, action, pending] = useActionState(submitPartnerOrder, initialState);
 const [key] = useState(() => crypto.randomUUID());
 const [city, setCity] = useState<'astana'|'almaty'>('astana');
 const selection = JSON.stringify(lines.map(({kind,slug,variantId,volumeId,quantity}) => ({kind,slug,variantId,volumeId,quantity})));
 return <main className={styles.page}>
  <Link href="/account?tab=partner">{t.back}</Link><h1>{t.title}</h1>
  {state.orderId ? <section className={styles.section}><h2>{t.request} {state.orderId.slice(0,8)}</h2><p>{t.success}</p><nav className={styles.nav}><Link href="/account?tab=partner">{t.orders}</Link><a href={`https://wa.me/${orderCities[city].phone}?text=${encodeURIComponent(t.whatsappMessage(state.orderId))}`} target="_blank" rel="noopener noreferrer">{t.manager}</a></nav></section> : <>
  <p>{t.introStart}<Link href="/account">{t.profile}</Link>{t.introEnd}</p>
  {lines.some(line => line.kind === 'coffee') && <p className={styles.note}>{t.coffee}</p>}
  {lines.length ? <><CartItems lines={lines} language={language}/>
   <form action={action} className={styles.form}><fieldset disabled={pending}>
    <input type="hidden" name="lines" value={selection}/><input type="hidden" name="key" value={key}/>
    <label>{t.city}<select name="city" value={city} onChange={e => setCity(e.target.value as 'astana'|'almaty')}><option value="astana">{t.astana}</option><option value="almaty">{t.almaty}</option></select></label>
    <label>{t.comment}<textarea name="note" maxLength={2000} placeholder={t.placeholder}/></label>
    <label className={styles.bonusPreference}><input type="checkbox" name="useBonus"/>{t.bonus}</label>
    <button type="submit">{pending ? t.sending : t.send}</button>
   </fieldset>{state.error && <p role="alert">{translateOrderError(state.error, language)}</p>}</form>
  </> : <p className={styles.note}>{t.empty}</p>}</>}
 </main>;
}

'use client';
import { useActionState, useRef, useState } from 'react';
import Link from 'next/link';
import { consumeSubmittedCart, useCartLines } from '@/app/cart/store';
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
 const [state, action, pending] = useActionState(async (previous: typeof initialState, form: FormData) => {
  const submitted = lines.map(line => ({...line}));
  const result = await submitPartnerOrder(previous, form);
  if (result.orderId) consumeSubmittedCart(submitted);
  return result;
 }, initialState);
 const [key] = useState(() => crypto.randomUUID());
 const [city, setCity] = useState<'astana'|'almaty'>('astana');
 const [cityOpen, setCityOpen] = useState(false);
 const citySelect = useRef<HTMLDivElement>(null);
 const selection = JSON.stringify(lines.map(({kind,slug,variantId,volumeId,quantity}) => ({kind,slug,variantId,volumeId,quantity})));
 return <main className={styles.page}>
  <Link href="/account?tab=partner">{t.back}</Link><h1>{t.title}</h1>
  {state.orderId ? <section className={styles.section}><h2>{t.request} {state.orderId.slice(0,8)}</h2><p>{t.success}</p><nav className={styles.nav}><Link href="/account?tab=partner">{t.orders}</Link><a href={`https://wa.me/${orderCities[city].phone}?text=${encodeURIComponent(t.whatsappMessage(state.orderId))}`} target="_blank" rel="noopener noreferrer">{t.manager}</a></nav></section> : <>
  <p>{t.introStart}<Link href="/account">{t.profile}</Link>{t.introEnd}</p>
  {lines.some(line => line.kind === 'coffee') && <p className={styles.note}>{t.coffee}</p>}
  {lines.length ? <><CartItems lines={lines} language={language}/>
   <form action={action} className={styles.form}><fieldset disabled={pending} className={styles.checkoutFields}>
    <input type="hidden" name="lines" value={selection}/><input type="hidden" name="key" value={key}/>
    <div className={styles.checkoutField} ref={citySelect} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setCityOpen(false); }}>
     <span id="partner-order-city-label">{t.city}</span>
     <input type="hidden" name="city" value={city}/>
     <button type="button" className={styles.citySelectTrigger} aria-labelledby="partner-order-city-label" aria-haspopup="listbox" aria-expanded={cityOpen} onClick={() => setCityOpen(open => !open)} onKeyDown={e => { if (e.key === 'Escape') setCityOpen(false); }}>
      {city === 'astana' ? t.astana : t.almaty}<span className={styles.citySelectChevron} aria-hidden="true"/>
     </button>
     {cityOpen && <div className={styles.citySelectMenu} role="listbox" aria-labelledby="partner-order-city-label">
      {(['astana','almaty'] as const).map(value => <button key={value} type="button" role="option" aria-selected={city === value} className={styles.citySelectOption} onClick={() => { setCity(value); setCityOpen(false); citySelect.current?.querySelector('button')?.focus(); }}>{value === 'astana' ? t.astana : t.almaty}</button>)}
     </div>}
    </div>
    <label className={styles.checkoutField}>{t.comment}<textarea name="note" rows={1} maxLength={2000} placeholder={t.placeholder}/></label>
    <label className={styles.bonusPreference}><input type="checkbox" name="useBonus"/>{t.bonus}</label>
    <button type="submit">{pending ? t.sending : t.send}</button>
   </fieldset>{state.error && <p role="alert">{translateOrderError(state.error, language)}</p>}</form>
  </> : <p className={styles.note}>{t.empty}</p>}</>}
 </main>;
}

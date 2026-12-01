'use client';
import Link from 'next/link';
import usePersistentLanguage from './usePersistentLanguage';
import styles from '../cart/cart.module.css';
export default function AccountButton() {
 const [language]=usePersistentLanguage();
 const label=language==='en'?'Partner account':language==='kz'?'Серіктес кабинеті':'Кабинет партнёра';
 return <Link href="/account" prefetch={false} className={styles.accountTrigger} aria-label={label} title={label}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2" strokeLinecap="round"/></svg></Link>;
}

'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Language } from '../components/language';
import type { CartLine } from './model';
import useOrderCity from './useOrderCity';
import { orderCities } from './cities';
import { buildWhatsAppCartUrl } from './whatsapp';
import styles from './cart.module.css';

export const routingCopy = {
  ru: { coffeeTab:'Кофе', application:'Перейти к заявке', whatsapp:'Заказать через WhatsApp', order:'Оформить заказ', partner:'Партнёрский заказ', coffee:'Кофе · розничный заказ', note:'Единая заявка менеджеру. Кофе — по розничной цене, без списания бонусов.', coffeeNote:'Кофе оформляется отдельно через WhatsApp.', pending:'Заявка на подключение партнёрской программы рассматривается. Пока вы можете заказать через менеджера.', login:'Вы партнёр Sketo? Войти в кабинет', send:'Отправить заказ в WhatsApp', city:'Выберите город', loading:'Проверяем способ оформления…', error:'Не удалось проверить статус аккаунта.', retry:'Повторить проверку' },
  en: { coffeeTab:'Coffee', application:'Continue to application', whatsapp:'Order via WhatsApp', order:'Place order', partner:'Partner order', coffee:'Coffee · retail order', note:'One request to your manager. Coffee is at retail price and cannot be paid with bonuses.', coffeeNote:'Order coffee separately via WhatsApp.', pending:'Your partner application is under review. You can order through a manager for now.', login:'Sketo partner? Sign in', send:'Send order via WhatsApp', city:'Choose a city', loading:'Checking checkout options…', error:'Could not check your account status.', retry:'Try again' },
  kz: { coffeeTab:'Кофе', application:'Өтінімге өту', whatsapp:'WhatsApp арқылы тапсырыс беру', order:'Тапсырысты рәсімдеу', partner:'Серіктестік тапсырыс', coffee:'Кофе · бөлшек тапсырыс', note:'Менеджерге бір өтінім жіберіледі. Кофе бөлшек бағамен, бонуссыз сатылады.', coffeeNote:'Кофені WhatsApp арқылы бөлек рәсімдеңіз.', pending:'Серіктестік бағдарламаға өтініміңіз қаралуда. Әзірге менеджер арқылы тапсырыс бере аласыз.', login:'Sketo серіктесісіз бе? Кіру', send:'Тапсырысты WhatsApp арқылы жіберу', city:'Қаланы таңдаңыз', loading:'Рәсімдеу тәсілін тексерудеміз…', error:'Аккаунт күйін тексеру мүмкін болмады.', retry:'Қайта тексеру' },
};

export function RetailCheckout({ lines, language }: { lines: CartLine[]; language: Language }) {
  const t = routingCopy[language];
  const city = useOrderCity();
  const [choosing, setChoosing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  return choosing ? <>
    <div className={styles.cityTabs} role="group" aria-label={t.city}>
      {(['astana','almaty'] as const).map(value => <button key={value} type="button" aria-pressed={confirmed && city.city === value} onClick={() => { city.select(value); setConfirmed(true); }}>{orderCities[value].name[language]}</button>)}
    </div>
    {confirmed ? <a className={styles.primary} href={buildWhatsAppCartUrl(lines, language, city.city)} target="_blank" rel="noopener noreferrer">{t.send}</a> : <button type="button" className={styles.primary} disabled>{t.send}</button>}
  </> : <button type="button" className={styles.primary} onClick={() => { city.initialize(); setChoosing(true); }}>{t.whatsapp}</button>;
}

export default function CheckoutActions({ status, lines, language, close, retry }: { status: string; lines: CartLine[]; language: Language; close: () => void; retry: () => void }) {
  const t = routingCopy[language];
  if (status === 'loading') return <p role="status" className={styles.note}>{t.loading}</p>;
  if (status === 'error') return <><p role="alert" className={styles.note}>{t.error}</p><button className={styles.textLink} onClick={retry}>{t.retry}</button></>;
  if (status === 'approved') return <><p className={styles.note}>{t.note}</p><Link className={styles.primary} href="/account/partner/order" onClick={close}>{t.application}</Link></>;

  return <>{status === 'pending' && <p className={styles.note}>{t.pending}</p>}<RetailCheckout lines={lines} language={language}/>{status === 'guest' && <Link className={styles.continue} href="/account/login?next=checkout" onClick={close}>{t.login} ↗</Link>}</>;
}

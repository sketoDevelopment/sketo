'use client';
import Image from 'next/image';
import { useId } from 'react';
import { pricedSaleProducts, type SaleProduct } from '@/lib/discounts/featured';
import useEquipmentRate, { useEquipmentRateStatus } from './useEquipmentRate';
import Link from 'next/link';
import type { Language } from './language';
import usePersistentLanguage from './usePersistentLanguage';
import { useDiscounts, useDiscountsAvailable } from './discounts/DiscountProvider';
import styles from './HomeCampaignBanner.module.css';
const copy={ru:{title:['Ваш ритуал.','По особой','цене.'],note:'Кофе и аксессуары с приятной разницей в цене.',cta:'Смотреть все предложения',terms:'На выбранные товары',up:'до',empty:'Новые предложения — скоро'},en:{title:['Your ritual.','At a special','price.'],note:'Coffee and accessories with a welcome difference in price.',cta:'Explore all offers',terms:'On selected products',up:'up to',empty:'New offers coming soon'},kz:{title:['Кофе рәсіміңіз.','Ерекше','бағамен.'],note:'Кофе мен аксессуарлар тиімді бағамен.',cta:'Барлық ұсыныстар',terms:'Таңдалған тауарларға',up:'дейін',empty:'Жаңа ұсыныстар жақында'}};
export default function HomeCampaignBanner({language:initialLanguage,products=[]}:{language:Language;products?:SaleProduct[]}) {
 const outlineId=useId().replace(/:/g,'');
 const [language]=usePersistentLanguage(initialLanguage);const discounts=useDiscounts();
 const available=useDiscountsAvailable();
 const needsRate=products.some(p=>p.equipmentPriceEur && discounts[p.key]>0);
 const rate=useEquipmentRate(needsRate);
 const rateStatus=useEquipmentRateStatus(needsRate);
 const pendingText={ru:'Актуальные цены уточняются',en:'Prices are being confirmed',kz:'Бағалар нақтылануда'}[language];
 const percent=Math.max(0,...pricedSaleProducts(products,discounts,rate).map(p=>p.percent));const t=copy[language];
 return <section className={styles.banner} id="special-offers" data-header-tone="light" aria-labelledby="campaign-title">
   <Image src="/photo/promotions/promo.png" alt="" fill sizes="100vw" className={styles.scene}/>
   <svg width="0" height="0" aria-hidden="true" className={styles.filters}><defs><filter id={outlineId} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius=".7" result="outer"/><feMorphology in="SourceAlpha" operator="erode" radius=".7" result="inner"/><feComposite in="outer" in2="inner" operator="out" result="edge"/><feFlood floodColor="#f2f0eb"/><feComposite in2="edge" operator="in"/></filter></defs></svg>
   <div className={styles.copy}><h2 id="campaign-title">{t.title.map((line,index)=><span key={line} style={index===1?{filter:`url(#${outlineId})`}:undefined}>{line}</span>)}</h2><p>{t.note}</p><Link href="/offers" className={styles.cta}>{t.cta}<span aria-hidden="true">↗</span></Link></div>
   <div className={styles.offer}>{percent ? <><small>{t.up}</small><strong>−{percent}%</strong></> : <span className={styles.empty}>{!available || (needsRate && rateStatus!=='ready') ? pendingText : t.empty}</span>}</div>
   <footer>{t.terms}</footer>
 </section>;
}

'use client';
import Image from 'next/image';
import { pricedSaleProducts, type SaleProduct } from '@/lib/discounts/featured';
import useEquipmentRate, { useEquipmentRateStatus } from './useEquipmentRate';
import Link from 'next/link';
import type { Language } from './language';
import usePersistentLanguage from './usePersistentLanguage';
import { useDiscounts, useDiscountsAvailable } from './discounts/DiscountProvider';
import styles from './HomeCampaignBanner.module.css';
const copy={ru:{title:['Хороший повод','для хорошего','кофе.'],note:'Особые цены на кофе, оборудование и аксессуары.',cta:'Смотреть все предложения',terms:'На выбранные товары',up:'до',empty:'Новые предложения — скоро'},en:{title:['A good reason','for great','coffee.'],note:'Special prices on coffee, equipment and accessories.',cta:'Explore all offers',terms:'On selected products',up:'up to',empty:'New offers coming soon'},kz:{title:['Жақсы кофеге','тамаша','себеп.'],note:'Кофе, жабдық және аксессуарларға ерекше бағалар.',cta:'Барлық ұсыныстар',terms:'Таңдалған тауарларға',up:'дейін',empty:'Жаңа ұсыныстар жақында'}};
export default function HomeCampaignBanner({language:initialLanguage,products=[]}:{language:Language;products?:SaleProduct[]}) {
 const [language]=usePersistentLanguage(initialLanguage);const discounts=useDiscounts();
 const available=useDiscountsAvailable();
 const needsRate=products.some(p=>p.equipmentPriceEur && discounts[p.key]>0);
 const rate=useEquipmentRate(needsRate);
 const rateStatus=useEquipmentRateStatus(needsRate);
 const pendingText={ru:'Актуальные цены уточняются',en:'Prices are being confirmed',kz:'Бағалар нақтылануда'}[language];
 const percent=Math.max(0,...pricedSaleProducts(products,discounts,rate).map(p=>p.percent));const t=copy[language];
 return <section className={styles.banner} id="special-offers" aria-labelledby="campaign-title">
   <Image src="/photo/promotions/sale-still-life.webp" alt="" fill sizes="100vw" className={styles.scene}/>
   <div className={styles.copy}><h2 id="campaign-title">{t.title.map(line=><span key={line}>{line}</span>)}</h2><p>{t.note}</p><Link href="/offers" className={styles.cta}>{t.cta}<span aria-hidden="true">↗</span></Link></div>
   <div className={styles.offer}>{percent ? <><small>{t.up}</small><strong>−{percent}%</strong></> : <span className={styles.empty}>{!available || (needsRate && rateStatus!=='ready') ? pendingText : t.empty}</span>}</div>
   <footer>{t.terms}</footer>
 </section>;
}

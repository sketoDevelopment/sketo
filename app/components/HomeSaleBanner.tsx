'use client';
import Image from 'next/image';
import Link from 'next/link';
import { selectSaleProduct, type SaleProduct } from '@/lib/discounts/featured';
import { discountedPrice } from '@/lib/discounts/model';
import { equipmentKztPrice, formatEquipmentPrice } from '@/lib/equipment-price';
import useEquipmentRate from './useEquipmentRate';
import usePersistentLanguage from './usePersistentLanguage';
import { useDiscounts, useDiscountsAvailable } from './discounts/DiscountProvider';
import type { Language } from './language';
import styles from './HomeSaleBanner.module.css';
const copy={ru:{day:'Товар дня',week:'Товар недели',cta:'Подробнее о товаре',label:'Выбор Sketo',note:'Одна хорошая вещь для вашего кофейного ритуала.',discount:'скидка'},en:{day:'Product of the day',week:'Product of the week',cta:'Explore the product',label:'Sketo selection',note:'One good thing for your daily coffee ritual.',discount:'save'},kz:{day:'Күн тауары',week:'Апта тауары',cta:'Тауар туралы',label:'Sketo таңдауы',note:'Күнделікті кофе рәсіміңізге арналған ерекше зат.',discount:'жеңілдік'}};
export default function HomeSaleBanner({language:initialLanguage,products=[],selectedKey,period='week'}:{language:Language;products?:SaleProduct[];selectedKey?:string|null;period?:'day'|'week'}) {
 const [language]=usePersistentLanguage(initialLanguage);
 const discounts=useDiscounts();
 const available=useDiscountsAvailable();
 const rate=useEquipmentRate(products.some(p=>p.equipmentPriceEur && (selectedKey===p.key || (!selectedKey && discounts[p.key]))));
 const manual=selectedKey ? products.find(p=>p.key===selectedKey && p.image) : null;
 const featured=selectedKey ? manual ? {...manual,base:manual.equipmentPriceEur?equipmentKztPrice(manual.equipmentPriceEur,rate):manual.base,percent:discounts[manual.key]??0} : null : selectSaleProduct(products,discounts,rate);
 if(!featured)return null;
 const t=copy[language],text=featured.content[language];
 const price=available ? discountedPrice(featured.base,featured.percent) : null;
 const active=available && price!==featured.base;
 return <section className={styles.banner} id="featured-product" aria-labelledby="featured-title">
   <header className={styles.header}><span className={styles.eyebrow}>{t.label}</span><span className={styles.period}>{t[period]}</span></header>
   <Link href={featured.href} className={styles.imageLink} aria-label={text.name} tabIndex={-1}><Image src={featured.image} alt="" fill unoptimized sizes="(max-width:700px) 90vw, 45vw" className={styles.image}/></Link>
   <div className={styles.copy}>
     <h2 id="featured-title">{text.name}</h2>{text.detail&&!text.name.toLocaleLowerCase().includes(text.detail.toLocaleLowerCase())&&<p className={styles.detail}>{text.detail}</p>}
     <div className={styles.prices}>
       {active&&<div className={styles.previous}><del>{formatEquipmentPrice(featured.base,Boolean(featured.from),language)}</del><span className={styles.offer}>−{featured.percent}%</span></div>}
       <strong>{formatEquipmentPrice(price,Boolean(featured.from),language)}</strong>
     </div>
     <Link href={featured.href} className={styles.cta}>{t.cta}<span aria-hidden="true">↗</span></Link>
   </div>
 </section>;
}

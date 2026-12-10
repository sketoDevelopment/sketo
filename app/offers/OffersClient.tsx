'use client';
import Image from 'next/image';
import Link from 'next/link';
import { type SaleProduct } from '@/lib/discounts/featured';
import { discountedPrice } from '@/lib/discounts/model';
import { equipmentKztPrice, formatEquipmentPrice } from '@/lib/equipment-price';
import type { Language } from '../components/language';
import usePersistentLanguage from '../components/usePersistentLanguage';
import useEquipmentRate, { useEquipmentRateStatus } from '../components/useEquipmentRate';
import { useDiscounts, useDiscountsAvailable } from '../components/discounts/DiscountProvider';
import ShopHeaderActions from '../components/ShopHeaderActions';
import Footer from '../components/Footer';
import styles from './offers.module.css';
const copy={ru:{title:'Особые предложения',note:'Хорошие вещи для вашего кофейного ритуала — по особой цене.',empty:'Сейчас активных предложений нет. Загляните в наш каталог.',catalog:'В каталог'},en:{title:'Special offers',note:'Good things for your coffee ritual, at a special price.',empty:'No active offers right now. Explore our catalogue.',catalog:'Explore the catalogue'},kz:{title:'Ерекше ұсыныстар',note:'Кофе рәсіміңізге арналған жақсы заттар — ерекше бағамен.',empty:'Қазір белсенді ұсыныстар жоқ. Каталогты қараңыз.',catalog:'Каталогқа'}};
export default function OffersClient({products,initialLanguage}:{products:SaleProduct[];initialLanguage:Language}) {
 const [language,setLanguage]=usePersistentLanguage(initialLanguage);const discounts=useDiscounts();
 const available=useDiscountsAvailable();
 const needsRate=products.some(p=>p.equipmentPriceEur && discounts[p.key]>0);
 const rate=useEquipmentRate(needsRate);
 const rateStatus=useEquipmentRateStatus(needsRate);
 const offers=products.filter(p=>discounts[p.key]>0 && p.image && (p.base || p.equipmentPriceEur)).map(p=>({...p,percent:discounts[p.key],base:p.equipmentPriceEur?equipmentKztPrice(p.equipmentPriceEur,rate):p.base}));
 const loading={ru:'Уточняем цену…',en:'Loading price…',kz:'Баға нақтылануда…'}[language];
 const unavailable={ru:'Не удалось загрузить актуальные предложения. Повторите попытку позже.',en:'Offers could not be loaded. Please try again later.',kz:'Ұсыныстарды жүктеу мүмкін болмады. Кейінірек қайталап көріңіз.'}[language];
 const t=copy[language];
 return <><header className={styles.header}><Link href="/" className={styles.logo} aria-label="Sketo — Home">sketo.</Link><ShopHeaderActions value={language} onChange={setLanguage}/></header><main className={styles.page}><p className={styles.label}>SKETO / SPECIAL OFFERS</p><h1>{t.title}</h1><p>{t.note}</p>{!available ? <p role="status">{unavailable}</p> : offers.length ? <div className={styles.grid}>{offers.map(p=><Link href={p.href} key={p.key} className={styles.card}><div className={styles.image}><Image src={p.image} alt={p.content[language].name} fill unoptimized sizes="(max-width:640px) 90vw, (max-width:1000px) 45vw, 30vw"/><span>−{p.percent}%</span></div><h2>{p.content[language].name}</h2><p>{p.content[language].detail}</p><div className={styles.price}>{p.base!==null&&<del>{formatEquipmentPrice(p.base,Boolean(p.from),language)}</del>}<strong>{p.base===null && rateStatus==='loading' ? loading : formatEquipmentPrice(discountedPrice(p.base,p.percent),Boolean(p.from),language)}</strong></div></Link>)}</div>:<div className={styles.empty}><p>{t.empty}</p><Link href="/catalog">{t.catalog} ↗</Link></div>}</main><Footer language={language}/></>;
}

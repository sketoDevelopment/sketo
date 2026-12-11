'use client';
import Image from 'next/image';
import { useState } from 'react';
import EditorSelect from '../staff/accessories/EditorSelect';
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
const controls={
 ru:{search:'Поиск по предложениям',placeholder:'Название товара',sort:'Сортировка',all:'Все',coffee:'Кофе',equipment:'Оборудование',accessory:'Аксессуары',discount:'Сначала большая скидка',low:'Сначала дешевле',high:'Сначала дороже',name:'По названию',found:'Найдено',reset:'Сбросить фильтры',none:'Ничего не найдено. Измените запрос или раздел.',more:'Показать ещё',label:'SKETO / ОСОБЫЕ ПРЕДЛОЖЕНИЯ'},
 en:{search:'Search offers',placeholder:'Product name',sort:'Sort by',all:'All',coffee:'Coffee',equipment:'Equipment',accessory:'Accessories',discount:'Biggest discount',low:'Price low to high',high:'Price high to low',name:'Name',found:'Found',reset:'Reset filters',none:'No matches. Try another search or section.',more:'Show more',label:'SKETO / SPECIAL OFFERS'},
 kz:{search:'Ұсыныстарды іздеу',placeholder:'Тауар атауы',sort:'Сұрыптау',all:'Барлығы',coffee:'Кофе',equipment:'Жабдық',accessory:'Аксессуарлар',discount:'Ең үлкен жеңілдік',low:'Алдымен арзаны',high:'Алдымен қымбаты',name:'Атауы бойынша',found:'Табылды',reset:'Сүзгілерді тазарту',none:'Ештеңе табылмады. Сұрауды немесе бөлімді өзгертіңіз.',more:'Тағы көрсету',label:'SKETO / ЕРЕКШЕ ҰСЫНЫСТАР'},
};
export default function OffersClient({products,initialLanguage}:{products:SaleProduct[];initialLanguage:Language}) {
 const [language,setLanguage]=usePersistentLanguage(initialLanguage);const discounts=useDiscounts();
 const [query,setQuery]=useState('');
 const [kind,setKind]=useState('all');
 const [sort,setSort]=useState('discount');
 const [limit,setLimit]=useState(24);
 const available=useDiscountsAvailable();
 const needsRate=products.some(p=>p.equipmentPriceEur && discounts[p.key]>0);
 const rate=useEquipmentRate(needsRate);
 const rateStatus=useEquipmentRateStatus(needsRate);
 const offers=products.filter(p=>discounts[p.key]>0 && p.image && (p.base || p.equipmentPriceEur)).map(p=>({...p,percent:discounts[p.key],base:p.equipmentPriceEur?equipmentKztPrice(p.equipmentPriceEur,rate):p.base}));
 const loading={ru:'Уточняем цену…',en:'Loading price…',kz:'Баға нақтылануда…'}[language];
 const unavailable={ru:'Не удалось загрузить актуальные предложения. Повторите попытку позже.',en:'Offers could not be loaded. Please try again later.',kz:'Ұсыныстарды жүктеу мүмкін болмады. Кейінірек қайталап көріңіз.'}[language];
 const t=copy[language],c=controls[language];
 const normalize=(value:string)=>value.toLocaleLowerCase().replace(/ё/g,'е').trim();
 const words=normalize(query).split(/\s+/).filter(Boolean);
 const filtered=offers.filter(p=>(kind==='all'||p.key.startsWith(`${kind}:`))&&words.every(word=>normalize([p.key,...Object.values(p.content).flatMap(text=>[text.name,text.detail])].join(' ')).includes(word))).sort((a,b)=>{
   const byName=a.content[language].name.localeCompare(b.content[language].name,language==='kz'?'kk':language);
   if(sort==='name')return byName;
   if(sort==='discount')return b.percent-a.percent||byName;
   const priceA=discountedPrice(a.base,a.percent),priceB=discountedPrice(b.base,b.percent);
   if(priceA===null)return priceB===null?byName:1;
   if(priceB===null)return -1;
   return (sort==='low'?priceA-priceB:priceB-priceA)||byName;
 });
 const reset=()=>{setQuery('');setKind('all');setSort('discount');setLimit(24);};
 return <div className={styles.shell}><header className={styles.header}><Link href="/" className={styles.logo} aria-label="Sketo — Home">sketo.</Link><ShopHeaderActions value={language} onChange={setLanguage}/></header><main className={styles.page}><div className={styles.intro}><p className={styles.label}>{c.label}</p><h1>{t.title}</h1><p>{t.note}</p></div>
 <div className={styles.toolbar}>
   <label className={styles.search}><span>{c.search}</span><input type="search" value={query} placeholder={c.placeholder} onChange={e=>{setQuery(e.target.value);setLimit(24);}}/></label>
   <div className={styles.sort}><span>{c.sort}</span><EditorSelect label={c.sort} value={sort} onChange={value=>{setSort(value);setLimit(24);}} options={[{value:'discount',label:c.discount},{value:'low',label:c.low},{value:'high',label:c.high},{value:'name',label:c.name}]}/></div>
   <div className={styles.filters}>{(['all','coffee','equipment','accessory'] as const).map(value=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>{setKind(value);setLimit(24);}}>{c[value]} <span>{value==='all'?offers.length:offers.filter(p=>p.key.startsWith(`${value}:`)).length}</span></button>)}</div>
 </div>
 {available&&<div className={styles.results}><span role="status" aria-live="polite">{c.found}: {filtered.length}</span>{(query||kind!=='all'||sort!=='discount')&&<button type="button" onClick={reset}>{c.reset} ↗</button>}</div>}{!available ? <p role="status">{unavailable}</p> : offers.length ? <><div className={styles.grid}>{filtered.slice(0,limit).map(p=><Link href={p.href} key={p.key} className={styles.card}><div className={styles.image}><Image src={p.image} alt={p.content[language].name} fill unoptimized sizes="(max-width:640px) 90vw, (max-width:1000px) 45vw, 30vw"/><span>−{p.percent}%</span></div><h2>{p.content[language].name}</h2><p>{p.content[language].detail}</p><div className={styles.price}>{p.base!==null&&<del>{formatEquipmentPrice(p.base,Boolean(p.from),language)}</del>}<strong>{p.base===null && rateStatus==='loading' ? loading : formatEquipmentPrice(discountedPrice(p.base,p.percent),Boolean(p.from),language)}</strong></div></Link>)}</div>{!filtered.length&&<div className={styles.empty}><p>{c.none}</p><button type="button" onClick={reset}>{c.reset}</button></div>}{filtered.length>limit&&<button className={styles.more} type="button" onClick={()=>setLimit(value=>value+24)}>{c.more} · {Math.min(24,filtered.length-limit)}</button>}</>:<div className={styles.empty}><p>{t.empty}</p><Link href="/catalog">{t.catalog} ↗</Link></div>}</main><Footer language={language}/></div>;
}

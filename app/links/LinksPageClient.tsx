"use client";

import Image from 'next/image';
import Link from 'next/link';
import LanguageSwitch from '../components/LanguageSwitch';
import usePersistentLanguage from '../components/usePersistentLanguage';
import type { Language } from '../components/language';
import styles from './links.module.css';

const places = [
  { id: 'astana', name: { ru: 'Астана', kz: 'Астана', en: 'Astana' }, address: { ru: 'ул. Мухтара Ауэзова, 2', kz: 'Мұхтар Әуезов көшесі, 2', en: '2 Mukhtar Auezov St.' }, hours: '08:00–22:00', map: 'https://maps.app.goo.gl/cFffiJuC9Q692hYv6', phone: '77473835398' },
  { id: 'almaty', name: { ru: 'Алматы', kz: 'Алматы', en: 'Almaty' }, address: { ru: 'ул. Бекхожина, 6', kz: 'Бекхожин көшесі, 6', en: '6 Bekhozhin St.' }, hours: '09:00–21:00', map: 'https://maps.app.goo.gl/JPp5vNd29ZqJdGwo8', phone: '77072782028' },
];

function Arrow() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" strokeWidth="1.5" /></svg>;
}

export default function LinksPageClient({ initialLanguage }: { initialLanguage: Language }) {
  const [language, setLanguage] = usePersistentLanguage(initialLanguage);
  const mapLabel = language === 'kz' ? 'Карта' : language === 'en' ? 'Map' : 'Карта';
  const daily = language === 'kz' ? 'күн сайын' : language === 'en' ? 'every day' : 'каждый день';
  return <main className={styles.page}>
    <div className={styles.sheet}>
      <header className={styles.header}>
        <Link href="/" aria-label="Sketo" className={styles.logo}><Image src="/logo.PNG" alt="Sketo" width={220} height={88} /></Link>
        <LanguageSwitch value={language} onChange={setLanguage} />
      </header>
      <div className={styles.photo}>
        <Image src="/photo/links/bg.webp" alt="" fill preload sizes="(max-width: 640px) 100vw, 640px" />
      </div>
      <div className={styles.content}>
        <section className={styles.intro}>
          <h1>Your coffee<br />partner</h1>
          <p className={styles.descriptor}>Coffee · Equipment · Accessories · Academy</p>
          <Link href="/" className={`${styles.button} ${styles.website}`}>
            <span>{language === 'kz' ? 'Сайтқа өту' : language === 'en' ? 'Visit website' : 'На сайт'}</span>
            <svg width="25" height="18" viewBox="0 0 25 18" fill="none" aria-hidden="true"><path d="M1 9h22M15 1l8 8-8 8" stroke="currentColor" strokeWidth="1.5" /></svg>
          </Link>
        </section>
        {places.map(place => <section key={place.id} className={styles.place} aria-labelledby={`city-${place.id}`}>
          <h2 id={`city-${place.id}`}>{place.name[language]}</h2>
          <a className={styles.address} href={place.map} target="_blank" rel="noopener noreferrer">{place.address[language]}</a>
          <p className={styles.hours}>{place.hours} / {daily}</p>
          <div className={styles.actions}>
            <a className={styles.button} href={place.map} target="_blank" rel="noopener noreferrer" aria-label={`${mapLabel}: ${place.name[language]}`}><span>{mapLabel}</span><Arrow /></a>
            <a className={styles.button} href={`https://wa.me/${place.phone}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp: ${place.name[language]}`}><span>WhatsApp</span><Arrow /></a>
          </div>
        </section>)}
        <footer className={styles.footer}><a href="https://www.instagram.com/sketo.coffee/" target="_blank" rel="noopener noreferrer">Instagram <Arrow /></a></footer>
      </div>
    </div>
  </main>;
}

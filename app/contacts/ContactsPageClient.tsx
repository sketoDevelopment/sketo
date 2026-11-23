"use client";

import Link from "next/link";
import { useState } from "react";
import Footer from "../components/Footer";
import ShopHeaderActions from "../components/ShopHeaderActions";
import { getContentLanguage } from "../components/language";
import usePersistentLanguage from "../components/usePersistentLanguage";
import styles from "./contacts.module.css";

const mapLink = "https://maps.app.goo.gl/cFffiJuC9Q692hYv6";
const mapEmbed =
  "https://www.google.com/maps?q=Mukhtar%20Auezov%20St%202%2C%20Astana%2C%20Kazakhstan&z=16&output=embed";
const almatyMapLink = "https://maps.app.goo.gl/JPp5vNd29ZqJdGwo8";
const almatyMapEmbed = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2906.2197296103027!2d76.9605378!3d43.2468165!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x38836f0052a0b801%3A0xd7702f17e2629087!2sSketo!5e0!3m2!1sru!2sge!4v1795435719750!5m2!1sru!2sge";

type ContactsPageClientProps = {
  initialLanguage: "ru" | "en" | "kz";
};

export default function ContactsPageClient({
  initialLanguage,
}: ContactsPageClientProps) {
  const [language, setLanguage] = usePersistentLanguage(initialLanguage);
  const [city, setCity] = useState<"astana" | "almaty">("astana");
  const currentLanguage = getContentLanguage(language);

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.topControls}>
          <Link href="/" className={styles.backLink}>
            <span className={styles.backLabel}>
              {currentLanguage === "kz" ? "артқа" : currentLanguage === "en" ? "back" : "назад"}
            </span>
          </Link>

          <ShopHeaderActions value={language} onChange={setLanguage} />
        </div>

        <div className={styles.contentColumn}>
          <div className={styles.titleBlock}>
            <h1 className={styles.title}>
              {currentLanguage === "kz" ? "sketo-ға\nкеліңіз" : currentLanguage === "en" ? "visit\nsketo" : "visit\nsketo"}
            </h1>
          </div>

          <div className={styles.infoPanel}>
            <div className={styles.cityTabs} role="group" aria-label={currentLanguage === "kz" ? "Қала" : currentLanguage === "en" ? "City" : "Город"}>
              <button type="button" className={styles.cityTab} aria-pressed={city === "astana"} onClick={() => setCity("astana")}>{currentLanguage === "en" ? "Astana" : "Астана"}</button>
              <button type="button" className={styles.cityTab} aria-pressed={city === "almaty"} onClick={() => setCity("almaty")}>{currentLanguage === "en" ? "Almaty" : "Алматы"}</button>
            </div>
            <div className={styles.copy}>
              <p className={styles.addressLead}>
                {city === "almaty" ? currentLanguage === "kz" ? "Бекхожин көшесі, 6" : currentLanguage === "en" ? "6 Bekhozhin St." : "ул. Бекхожина, 6" : currentLanguage === "kz" ? "Мұхтар Әуезов көшесі, 2" : currentLanguage === "en"
                  ? "Mukhtar Auezov St 2"
                  : "ул. Мухтара Ауэзова, 2"}
              </p>
              <p className={styles.lead}>
                {currentLanguage === "kz" ? "Кофехана, дән, өзіңізбен алып кету және жеткізу — бір жерде. Орынды тез тауып, оған оңай жетуге қажет ақпараттың бәрі осында." : currentLanguage === "en"
                  ? "Cafe, beans, takeaway, and delivery in one place. Everything you need to find the space quickly and get there without extra steps is collected here."
                  : "Кофейня, зерно, takeaway и доставка в одном месте. Всё, что нужно, чтобы быстро найти пространство и без лишних шагов добраться до него, собрано здесь."}
              </p>
            </div>

            <div className={styles.detailsList}>
              <div className={styles.detailRow}>
                <p className={styles.detailLabel}>
                  {currentLanguage === "kz" ? "қала" : currentLanguage === "en" ? "city" : "город"}
                </p>
                <p className={styles.detailValue}>
                  {city === "almaty" ? currentLanguage === "en" ? "Almaty, Kazakhstan" : currentLanguage === "kz" ? "Алматы, Қазақстан" : "Алматы, Казахстан" : currentLanguage === "kz" ? "Астана, Қазақстан" : currentLanguage === "en"
                    ? "Astana, Kazakhstan"
                    : "Астана, Казахстан"}
                </p>
              </div>

              <div className={styles.detailRow}>
                <p className={styles.detailLabel}>
                  {currentLanguage === "kz" ? "телефон" : currentLanguage === "en" ? "phone" : "телефон"}
                </p>
                <a href={city === "almaty" ? "tel:+77072782028" : "tel:+77473835398"} className={styles.detailValueLink}>
                  {city === "almaty" ? "+7 707 278 20 28" : "+7 747 383 53 98"}
                </a>
              </div>

              <div className={styles.detailRow}>
                <p className={styles.detailLabel}>
                  {currentLanguage === "kz" ? "жұмыс уақыты" : currentLanguage === "en" ? "hours" : "часы работы"}
                </p>
                <p className={styles.detailValue}>
                  {city === "almaty" ? currentLanguage === "kz" ? "09:00 - 21:00 / күн сайын" : currentLanguage === "en" ? "09:00 - 21:00 / every day" : "09:00 - 21:00 / каждый день" : currentLanguage === "kz" ? "08:00 - 22:00 / күн сайын" : currentLanguage === "en"
                    ? "08:00 - 22:00 / every day"
                    : "08:00 - 22:00 / каждый день"}
                </p>
              </div>

              <div className={styles.detailRow}>
                <p className={styles.detailLabel}>
                  {currentLanguage === "kz" ? "формат" : currentLanguage === "en" ? "format" : "формат"}
                </p>
                <p className={styles.detailValue}>
                  {currentLanguage === "kz" ? "кофе / өзіңізбен алып кету / дән" : currentLanguage === "en"
                    ? "coffee / takeaway / beans"
                    : "кофе / takeaway / зерно"}
                </p>
              </div>
              <div className={styles.detailRow}>
                <p className={styles.detailLabel}>
                  {currentLanguage === "kz" ? "мәліметтер" : currentLanguage === "en" ? "details" : "детали"}
                </p>
                <p className={styles.detailValue}>
                  {currentLanguage === "kz" ? "брю-бар, дән, жеткізу, жабдық бойынша кеңес" : currentLanguage === "en"
                    ? "brew bar, beans, delivery, equipment consulting"
                    : "brew bar, зерно, доставка, консультации по оборудованию"}
                </p>
              </div>
            </div>

            <div className={styles.actions}>
              <a
                href={city === "almaty" ? almatyMapLink : mapLink}
                target="_blank"
                rel="noreferrer"
                className={styles.primaryLink}
              >
                {currentLanguage === "kz" ? "Google Maps-та ашу" : currentLanguage === "en"
                  ? "open in Google Maps"
                  : "открыть в Google Maps"}
              </a>
            </div>

            <p className={styles.note}>
              {city === "almaty" ? currentLanguage === "kz" ? "Кофе, дән, өзіңізбен алып кету және жабдық бойынша кеңес үшін 09:00-ден 21:00-ге дейін келіңіз." : currentLanguage === "en" ? "Visit us from 09:00 to 21:00 for coffee, beans, takeaway, and equipment consultations." : "Ждём вас с 09:00 до 21:00 за кофе, зерном, takeaway и консультациями по оборудованию." : currentLanguage === "kz" ? "Кофе, дән, өзіңізбен алып кету және жабдық бойынша кеңес үшін күн сайын 08:00-ден 22:00-ге дейін ашықпыз." : currentLanguage === "en"
                ? "Open daily from 08:00 to 22:00 for coffee, beans, takeaway, and equipment consultations."
                : "Открыты ежедневно с 08:00 до 22:00 для кофе, зерна, takeaway и консультаций по оборудованию."}
            </p>
          </div>
        </div>

        <div className={styles.mapPanel}>
          <iframe
            title={
              currentLanguage === "kz" ? "Sketo Coffee Company картасы" : currentLanguage === "en"
                ? "Sketo Coffee Company map"
                : "Карта Sketo Coffee Company"
            }
            src={city === "almaty" ? almatyMapEmbed : mapEmbed}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className={styles.mapFrame}
          />
        </div>
      </section>

      <Footer language={currentLanguage} />
    </main>
  );
}

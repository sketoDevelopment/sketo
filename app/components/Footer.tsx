import Link from "next/link";
import Image from "next/image";
import type { Language } from "./language";
import styles from "./Footer.module.css";

type FooterProps = {
  language: Language;
};

export default function Footer({ language }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerBrand}>
        <Link
          href="/"
          className={styles.footerLogo}
          aria-label={language === "kz" ? "Sketo басты беті" : language === "en" ? "Sketo home" : "Главная Sketo"}
        >
          <Image
            src="/logo.PNG"
            alt="Sketo"
            width={220}
            height={88}
            className={styles.footerLogoImage}
          />
        </Link>
      </div>

      <div className={styles.footerColumns}>
        <div className={styles.footerColumn}>
          <p className={styles.footerTitle}>
            {language === "kz" ? "Навигация" : language === "en" ? "Navigation" : "Навигация"}
          </p>
          <Link href="/catalog" className={styles.footerLink}>
            {language === "kz" ? "Кофе" : language === "en" ? "Coffee" : "Кофе"}
          </Link>
          <Link href="/equipment" className={styles.footerLink}>
            {language === "kz" ? "Жабдық" : language === "en" ? "Equipment" : "Оборудование"}
          </Link>
          <Link href="/accessories" className={styles.footerLink}>
            {language === "kz" ? "Аксессуарлар" : language === "en" ? "Accessories" : "Аксессуары"}
          </Link>
          <Link href="/b2b" className={styles.footerLink}>
            B2B
          </Link>
          <Link href="/academy" className={styles.footerLink}>
            {language === "kz" ? "Академия" : language === "en" ? "Academy" : "Академия"}
          </Link>
          <Link href="/info" className={styles.footerLink}>
            {language === "kz" ? "Сатып алушыларға ақпарат" : language === "en" ? "Customer information" : "Информация для покупателей"}
          </Link>
        </div>

        <div className={styles.footerColumn}>
          <p className={styles.footerTitle}>
            {language === "kz" ? "Әлеуметтік желілер" : language === "en" ? "Social" : "Соцсети"}
          </p>
          <a
            href="https://www.instagram.com/sketo.coffee?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw=="
            className={styles.footerLink}
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://wa.me/c/77473835398"
            className={styles.footerLink}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
        </div>

        <div className={styles.footerColumn}>
          <p className={styles.footerTitle}>
            {language === "kz" ? "Байланыс" : language === "en" ? "Contact" : "Контакты"}
          </p>
          <Link href="/contacts" className={styles.footerLink}>
            {language === "kz" ? "Байланыс беті" : language === "en" ? "Contact page" : "Страница контактов"}
          </Link>
          <div className={styles.footerLocation}>
            <a href="https://maps.app.goo.gl/cFffiJuC9Q692hYv6" className={styles.footerLink} target="_blank" rel="noreferrer">
              {language === "kz" ? "Астана, Мұхтар Әуезов көшесі, 2" : language === "en" ? "Astana, 2 Mukhtar Auezov St." : "Астана, ул. Мухтара Ауэзова, 2"}
            </a>
            <a href="tel:+77473835398" className={styles.footerLink}>+7 747 383 53 98</a>
          </div>
          <div className={styles.footerLocation}>
            <a href="https://maps.app.goo.gl/JPp5vNd29ZqJdGwo8" className={styles.footerLink} target="_blank" rel="noreferrer">
              {language === "kz" ? "Алматы, Бекхожин көшесі, 6" : language === "en" ? "Almaty, 6 Bekhozhin St." : "Алматы, ул. Бекхожина, 6"}
            </a>
            <a href="tel:+77072782028" className={styles.footerLink}>+7 707 278 20 28</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

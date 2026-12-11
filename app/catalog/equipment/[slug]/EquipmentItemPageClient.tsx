"use client";

import Link from "next/link";
import Footer from "../../../components/Footer";
import ShopHeaderActions from "../../../components/ShopHeaderActions";
import { getContentLanguage } from "../../../components/language";
import usePersistentLanguage from "../../../components/usePersistentLanguage";
import {
  equipmentBrandLabels,
  equipmentTypeLabels,
  type EquipmentItem,
  getEquipmentItemContent,
} from "../equipment-data";
import EquipmentMediaGallery from "./EquipmentMediaGallery";
import ProductOrderButton from "../../../components/ProductOrderButton";
import { localizeProduct } from "../../../cart/model";
import styles from "./equipment-item.module.css";
import useEquipmentRate from "../../../components/useEquipmentRate";
import SalePrice from "../../../components/discounts/SalePrice";
import { equipmentKztPrice, formatEquipmentPrice } from "@/lib/equipment-price";

type EquipmentItemPageClientProps = {
  productUrl: string;
  item: EquipmentItem;
  itemIndex: number;
  initialLanguage: "ru" | "en" | "kz";
};

export default function EquipmentItemPageClient({
  item,
  itemIndex,
  initialLanguage,
  productUrl,
}: EquipmentItemPageClientProps) {
  const [language, setLanguage] = usePersistentLanguage(initialLanguage);
  const currentLanguage = getContentLanguage(language);
  const content = getEquipmentItemContent(item, currentLanguage);
  const rate = useEquipmentRate();
  const unitPrice = equipmentKztPrice(item.equipmentPriceEur, rate);
  const price = formatEquipmentPrice(unitPrice, Boolean(item.equipmentPriceFrom), currentLanguage);

  return (
    <main className={styles.page}>
      <div className={styles.contentShell}>
        <div className={styles.topBar}>
          <Link
            href="/"
            className={styles.homeLogo}
            aria-label={currentLanguage === "kz" ? "Sketo басты беті" : currentLanguage === "en" ? "Sketo home" : "Главная Sketo"}
          >
            sketo.
          </Link>
          <ShopHeaderActions value={language} onChange={setLanguage} />
        </div>

        <section className={styles.layout}>
          <Link href="/equipment" prefetch={true} scroll={false} className={styles.backLink}>
            {currentLanguage === "kz" ? "Жабдыққа оралу" : currentLanguage === "en"
              ? "Back to equipment"
              : "Назад к оборудованию"}
          </Link>

          <div className={styles.techMeta}>
            <p className={styles.techMetaText}>
              {currentLanguage === "kz" ? "ТАУАР" : currentLanguage === "en" ? "ITEM" : "ТОВАР"}{" "}
              {(itemIndex + 1).toString().padStart(2, "0")}
            </p>
            <p className={styles.techMetaText}>
              {currentLanguage === "kz" ? "АРТИКУЛ" : currentLanguage === "en" ? "ARTICLE" : "АРТИКУЛ"} /{" "}
              {item.slug.toUpperCase()}
            </p>
            <p className={styles.techMetaText}>
              {currentLanguage === "kz" ? "ГАЛЕРЕЯ" : currentLanguage === "en" ? "GALLERY" : "ГАЛЕРЕЯ"} /{" "}
              {String(item.images.length).padStart(2, "0")}{" "}
              {currentLanguage === "kz" ? "КАДР" : currentLanguage === "en" ? "FRAMES" : "КАДРОВ"}
            </p>
          </div>

          <EquipmentMediaGallery
            images={item.images}
            name={item.name}
            language={currentLanguage}
          />

          <div className={styles.infoPanel}>
            <div className={styles.headline}>
              <h1 className={styles.title}>{item.name}</h1>
            </div>

            <div className={styles.infoCard}>
              <p className={styles.sectionLabel}>
                {currentLanguage === "kz" ? "Шолу" : currentLanguage === "en" ? "Overview" : "Обзор"}
              </p>
              <p className={styles.description}>{content.description}</p>
            </div>

            <div className={styles.infoCard}>
              <p className={styles.sectionLabel}>
                {currentLanguage === "kz" ? "Конфигурация" : currentLanguage === "en" ? "Configuration" : "Конфигурация"}
              </p>
              <div className={styles.detailsList}>
                <div className={styles.detailRow}>
                  <p className={styles.detailLabel}>
                    {currentLanguage === "kz" ? "Бренд" : currentLanguage === "en" ? "Brand" : "Бренд"}
                  </p>
                  <p className={styles.detailValue}>
                    {equipmentBrandLabels[currentLanguage][item.brand]}
                  </p>
                </div>
                <div className={styles.detailRow}>
                  <p className={styles.detailLabel}>
                    {currentLanguage === "kz" ? "Түрі" : currentLanguage === "en" ? "Type" : "Тип"}
                  </p>
                  <p className={styles.detailValue}>
                    {equipmentTypeLabels[currentLanguage][item.type]}
                  </p>
                </div>
                <div className={styles.detailRow}>
                  <p className={styles.detailLabel}>
                    {currentLanguage === "kz" ? "Санат" : currentLanguage === "en" ? "Category" : "Категория"}
                  </p>
                  <p className={styles.detailValue}>{content.category}</p>
                </div>
                <div className={styles.detailRow}>
                  <p className={styles.detailLabel}>
                    {currentLanguage === "kz" ? "Мәртебе" : currentLanguage === "en" ? "Status" : "Статус"}
                  </p>
                  <p className={styles.detailValue}>{content.status}</p>
                </div>
              </div>
            </div>

            <div className={styles.infoCard}>
              <p className={styles.sectionLabel}>
                {currentLanguage === "kz" ? "Мәліметтер" : currentLanguage === "en" ? "Details" : "Детали"}
              </p>
              <div className={styles.detailsList}>
                {content.details.map((detail) => (
                  <div key={detail.label} className={styles.detailRow}>
                    <p className={styles.detailLabel}>{detail.label}</p>
                    <p className={styles.detailValue}>{detail.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.purchase}>
              <p className={styles.sectionLabel}>
                {currentLanguage === "kz" ? "Баға / Мәртебе" : currentLanguage === "en" ? "Price / Status" : "Цена / Наличие"}
              </p>
              <div className={styles.priceLine} aria-live="polite">
                <p className={styles.productPrice}><SalePrice productKey={`equipment:${item.slug}`} base={unitPrice} from={Boolean(item.equipmentPriceFrom)} language={currentLanguage}/></p>
                <p className={styles.priceMeta}>{content.status}</p>
              </div>
              <ProductOrderButton kind="equipment" language={currentLanguage} name={item.name}
                slug={item.slug} productUrl={productUrl} price={price}
                unavailable={item.translations.ru.status === "Нет в наличии"}
                cartItem={{ kind: "equipment", slug: item.slug, href: `/equipment/${item.slug}`, image: item.images[0] || "/image-unavailable.svg", unitPrice,
                  equipmentPriceEur: item.equipmentPriceEur, priceFrom: item.equipmentPriceFrom,
                  content: localizeProduct(locale => ({ name: item.name, detail: item.translations[locale].category })) }} />
            </div>
          </div>
        </section>

        <section
          className={`${styles.sectionBlock} ${styles.sectionBlockFeatures}`}
        >
          <div className={styles.sectionIntro}>
            <p className={styles.sectionKicker}>01</p>
            <h2 className={styles.sectionTitle}>
              {currentLanguage === "kz" ? "негізгі ерекшеліктер" : currentLanguage === "en"
                ? "essential features"
                : "ключевые особенности"}
            </h2>
          </div>

          <div className={styles.featuresGrid}>
            {content.features.map((feature) => (
              <article key={feature.title} className={styles.featureCard}>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDescription}>
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.sectionBlock}>
          <div className={styles.sectionIntro}>
            <p className={styles.sectionKicker}>02</p>
            <h2 className={styles.sectionTitle}>
              {currentLanguage === "kz" ? "техникалық сипаттамалар" : currentLanguage === "en"
                ? "technical specifications"
                : "технические характеристики"}
            </h2>
          </div>

          <div className={styles.specificationsList}>
            {content.specifications.map((specification) => (
              <div
                key={specification.label}
                className={styles.specificationRow}
              >
                <p className={styles.specificationLabel}>
                  {specification.label}
                </p>
                <p className={styles.specificationValue}>
                  {specification.value}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Footer language={currentLanguage} />
    </main>
  );
}

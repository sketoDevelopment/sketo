"use client";

import AboutSketo from "./components/AboutSketo";
import Footer from "./components/Footer";
import HomeHero from "./components/HomeHero";
import MatchaFeature from "./components/MatchaFeature";
import SeasonalMenu from "./components/SeasonalMenu";
import SplitCatalogPromo from "./components/SplitCatalogPromo";
import { getContentLanguage } from "./components/language";
import usePersistentLanguage from "./components/usePersistentLanguage";
import styles from "./page.module.css";
import type { ReactNode } from "react";

type HomePageClientProps = {
  initialLanguage: "ru" | "en" | "kz";
  productShelves?: ReactNode;
  saleBannerEnabled?: boolean;
  saleBanner?: ReactNode;
  campaignBanner?: ReactNode;
};

export default function HomePageClient({
  initialLanguage,
  productShelves,
  saleBannerEnabled = true,
  saleBanner,
  campaignBanner,
}: HomePageClientProps) {
  const [language, setLanguage] = usePersistentLanguage(initialLanguage);
  const currentLanguage = getContentLanguage(language);

  return (
    <main className={styles.page}>
      <HomeHero saleBannerEnabled={saleBannerEnabled} language={language} onLanguageChange={setLanguage} />

      <section id="quote-section" className={styles.quoteSection}>
        <div className={styles.quoteContent}>
          <p className={styles.quoteText}>
            {currentLanguage === "kz" ? "Кофе — зейінді арттырып, уақытты баяулататын және қарапайым әңгімені жылы әрі есте қаларлық сәтке айналдыратын үзіліс." : currentLanguage === "en"
              ? "Coffee is a pause that sharpens attention, slows down time, and turns an ordinary conversation into something warm, precise, and memorable."
              : "Кофе — это пауза, которая обостряет внимание, замедляет время и превращает обычный разговор в нечто теплое, точное и запоминающееся."}
          </p>
        </div>
      </section>

      {campaignBanner}

      <AboutSketo language={currentLanguage} />

      <SplitCatalogPromo language={currentLanguage} />
      {saleBannerEnabled && saleBanner}
      {productShelves}
      <MatchaFeature language={currentLanguage} />
      <SeasonalMenu language={currentLanguage} />
      <Footer language={currentLanguage} />
    </main>
  );
}

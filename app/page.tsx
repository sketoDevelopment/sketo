import { getPromotionSettings } from "@/lib/discounts/server";
import { getInitialLanguage } from "./components/getInitialLanguage";
import HomeCampaignBanner from "./components/HomeCampaignBanner";
import PromotionWindow from "./components/PromotionWindow";
import PromotionPlaceholder from "./components/PromotionPlaceholder";
import HomeSaleBannerData, { getSaleProducts } from "./components/HomeSaleBannerData";
import HomePageClient from "./HomePageClient";
import { Suspense } from "react";
import HomeProductShelves from "./components/HomeProductShelves";
import HomeProductShelvesData from "./components/HomeProductShelvesData";

async function Campaign({language}:{language:"ru"|"en"|"kz"}) {
  return <HomeCampaignBanner language={language} products={await getSaleProducts()}/>;
}

export default async function Home() {
  const [initialLanguage, settings] = await Promise.all([getInitialLanguage(), getPromotionSettings().catch(() => null)]);

  // This server-render timestamp is serialized to keep the client's first render identical.
  // eslint-disable-next-line react-hooks/purity
  const now=Date.now();
  return <HomePageClient campaignBanner={settings?.banner_enabled ? <PromotionWindow start={settings.banner_starts_at} end={settings.banner_ends_at} initialNow={now}><Suspense fallback={<PromotionPlaceholder kind="campaign"/>}><Campaign language={initialLanguage}/></Suspense></PromotionWindow> : null} saleBanner={settings?.featured_enabled ? <PromotionWindow start={settings.featured_starts_at} end={settings.featured_ends_at} initialNow={now}><Suspense fallback={<PromotionPlaceholder kind="featured"/>}><HomeSaleBannerData language={initialLanguage} selectedKey={settings.featured_key} period={settings.featured_period}/></Suspense></PromotionWindow> : null} saleBannerEnabled={settings?.featured_enabled ?? false} initialLanguage={initialLanguage} productShelves={
    <Suspense fallback={<HomeProductShelves initialLanguage={initialLanguage} loading />}>
      <HomeProductShelvesData initialLanguage={initialLanguage} />
    </Suspense>
  } />;
}

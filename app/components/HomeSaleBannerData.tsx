import { getAccessories } from '@/app/accessories/data';
import { accessoryContent, accessoryVolumes, variantImages, volumeLabel } from '@/app/accessories/model';
import { getCoffeeRecommendationItems } from '@/app/catalog/catalog-db';
import { getEquipmentCatalogItems } from '@/app/catalog/equipment/equipment-db';
import { parseKztPrice, toMinorUnits } from '@/app/cart/model';
import type { SaleProduct } from '@/lib/discounts/featured';
import type { Language } from './language';
import HomeSaleBanner from './HomeSaleBanner';
import { cache } from 'react';
const localized = (fn: (language:Language) => {name:string;detail:string}): SaleProduct['content'] => ({ru:fn('ru'),en:fn('en'),kz:fn('kz')});
export const getSaleProducts = cache(async (): Promise<SaleProduct[]> => {
  // Shared catalogue caches also serve the home shelves; no separate per-product requests.
  const [accessories, coffee, equipment] = await Promise.allSettled([getAccessories(),getCoffeeRecommendationItems(),getEquipmentCatalogItems()]);
  const products:SaleProduct[] = [];
  if (accessories.status === 'fulfilled') for (const item of accessories.value) {
    // Match the default colour/volume on the linked product page exactly.
    const variant = item.variants[0];
    if (!variant) continue;
    const volume = accessoryVolumes(item,variant.id)[0];
    const option = volume ?? variant;
    const base = option.currency === 'KZT' ? toMinorUnits(option.price) : null;
    const image = variantImages(item,variant.id,volume?.id)[0]?.url;
    if (!image) continue;
    products.push({key:`accessory:${item.slug}`,href:`/accessories/${item.slug}`,image,base,
      priority: ({kettles:0,grinders:1,drinkware:2,'coffee-makers':3} as Record<string,number>)[item.category] ?? 5,
      content:localized(language => ({name:accessoryContent(item,language).name,detail:[variant.color,volume ? volumeLabel(volume,language) : ''].filter(Boolean).join(' · ')}))});
  }
  if (coffee.status === 'fulfilled') for (const item of coffee.value) products.push({key:`coffee:${item.slug}`,href:`/catalog/${item.slug}`,image:item.image,base:parseKztPrice(item.price),priority:6,
    content:localized(language => ({name:item.translations[language].name,detail:item.translations[language].size}))});
  if (equipment.status === 'fulfilled') for (const item of equipment.value) products.push({key:`equipment:${item.slug}`,href:`/equipment/${item.slug}`,image:item.image,base:null,equipmentPriceEur:item.equipmentPriceEur,from:item.equipmentPriceFrom,priority:7,
    content:localized(language => ({name:item.name,detail:item.translations[language].category}))});
  return products;
});
export default async function HomeSaleBannerData({ language, selectedKey, period }: { language:Language; selectedKey?:string | null; period?:'day'|'week' }) {
  return <HomeSaleBanner language={language} products={await getSaleProducts()} selectedKey={selectedKey} period={period}/>;
}

import type { Language } from '@/app/components/language';
import type { DiscountMap } from './model';
import { equipmentKztPrice, type EquipmentRate } from '@/lib/equipment-price';
export type SaleProduct = {
  key: string; href: string; image: string; base: number | null; priority: number;
  equipmentPriceEur?: string | null; from?: boolean;
  content: Record<Language, { name: string; detail: string }>;
};
export function pricedSaleProducts(products: SaleProduct[], discounts: DiscountMap, rate: EquipmentRate | null) {
  return products.map(product => ({ ...product,
    base: product.equipmentPriceEur ? equipmentKztPrice(product.equipmentPriceEur,rate) : product.base,
    percent: discounts[product.key] ?? 0,
  })).filter(product => product.image && product.base !== null && product.base > 0)
    .sort((a,b) => b.percent-a.percent || a.priority-b.priority || a.key.localeCompare(b.key));
}

export function selectSaleProduct(products: SaleProduct[], discounts: DiscountMap, rate: EquipmentRate | null) {
  return pricedSaleProducts(products,discounts,rate)[0] ?? null;
}

'use client';
import type { Language } from '../language';
import { discountedPrice } from '@/lib/discounts/model';
import { formatEquipmentPrice } from '@/lib/equipment-price';
import { useDiscounts, useDiscountsAvailable } from './DiscountProvider';
import styles from './sale.module.css';
export default function SalePrice({ productKey, base, language, from = false, fallback }: {
  productKey: string; base: number | null; language: Language; from?: boolean; fallback?: string;
}) {
  const available = useDiscountsAvailable();
  const percent = useDiscounts()[productKey] ?? 0;
  const price = discountedPrice(base, percent);
  if (!available) return <>{formatEquipmentPrice(null, false, language)}</>;
  if (price === base) return <>{fallback ?? formatEquipmentPrice(base, from, language)}</>;
  return <span className={styles.price}><del>{formatEquipmentPrice(base, from, language)}</del><span>{formatEquipmentPrice(price, from, language)}</span><small>−{percent}%</small></span>;
}

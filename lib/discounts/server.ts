import 'server-only';
import type postgres from 'postgres';
import { unstable_cache } from 'next/cache';
import { loyaltyDb } from '@/lib/loyalty/database';
import { discountMap, type DiscountProduct, type DiscountRule } from './model';
export async function readRules(tx: postgres.TransactionSql): Promise<DiscountRule[]> {
  return Array.from(await tx<DiscountRule[]>`SELECT id,name,percent,scope,targets,enabled FROM public.catalog_discounts d WHERE NOT EXISTS (SELECT 1 FROM public.catalog_discount_events e WHERE e.discount_id=d.id AND e.after_value->>'deleted'='true') ORDER BY created_at DESC,id`);
}
export async function readDiscountProducts(tx: postgres.TransactionSql, publicOnly = false): Promise<DiscountProduct[]> {
  const rows = await tx`SELECT type::text AS kind,slug,name,equipment_type::text AS category,filters FROM public.products WHERE (NOT ${publicOnly} OR editorial_state='published')
    UNION ALL SELECT 'accessory',slug,name,category,ARRAY[]::text[] FROM public.accessory_products WHERE (NOT ${publicOnly} OR editorial_state='published')`;
  return rows.map(row => ({ key: `${row.kind}:${row.slug}`, name: row.name || row.slug, kind: row.kind,
    categories: row.kind === 'coffee' ? (row.filters ?? []).map((filter: string) => `coffee:${filter}`) : row.category ? [`${row.kind}:${row.category}`] : [] }));
}
export const getDiscountMap = unstable_cache(async () => loyaltyDb(async tx => {
  const rules = await readRules(tx);
  if (!rules.some(rule => rule.enabled)) return {};
  return discountMap(await readDiscountProducts(tx, true), rules);
}), ['catalog-discounts-v1'], { tags: ['catalog-discounts','products','coffee-catalog','equipment-catalog','accessories-catalog'], revalidate: 60 });

export async function readBannerEnabled(tx: postgres.TransactionSql): Promise<boolean> {
  const [settings] = await tx`SELECT banner_enabled FROM public.catalog_promotion_settings WHERE id=true`;
  return settings?.banner_enabled === true;
}
export const getSaleBannerEnabled = unstable_cache(
  () => loyaltyDb(readBannerEnabled), ['sale-banner-settings-v1'],
  { tags: ['sale-banner-settings'], revalidate: 60 },
);

export async function readPromotionSettings(tx: postgres.TransactionSql) {
  const [row] = await tx`SELECT * FROM public.catalog_promotion_settings WHERE id=true`;
  return { ...row,
    banner_starts_at: row.banner_starts_at?.toISOString() ?? null,
    banner_ends_at: row.banner_ends_at?.toISOString() ?? null,
    featured_starts_at: row.featured_starts_at?.toISOString() ?? null,
    featured_ends_at: row.featured_ends_at?.toISOString() ?? null,
  } as import('./promotions').PromotionSettings;
}
export const getPromotionSettings = unstable_cache(() => loyaltyDb(readPromotionSettings),
  ['promotion-settings-v2'], {tags:['sale-banner-settings'],revalidate:60});

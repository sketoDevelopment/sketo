export type DiscountProduct = { key: string; name: string; kind: string; categories: string[] };
export type DiscountRule = { id: string; name: string; percent: number; scope: 'all' | 'kind' | 'category' | 'product'; targets: string[]; enabled: boolean };
export type DiscountMap = Record<string, number>;
export function discountPercent(product: DiscountProduct, rules: DiscountRule[]) {
  return rules.reduce((best, rule) => {
    const matches = rule.scope === 'all' || rule.targets.some(target =>
      rule.scope === 'kind' ? target === product.kind : rule.scope === 'product' ? target === product.key : product.categories.includes(target));
    return rule.enabled && matches ? Math.max(best, rule.percent) : best;
  }, 0);
}
// Prices are integer minor currency units. Never turn a quote into a zero price.
export function discountedPrice(base: number | null, percent: number): number | null {
  if (base === null || base <= 0 || !Number.isInteger(percent) || percent < 1 || percent > 99) return base;
  return Math.max(1, Math.round(base * (100 - percent) / 100));
}
export function discountMap(products: DiscountProduct[], rules: DiscountRule[]): DiscountMap {
  return Object.fromEntries(products.flatMap(product => {
    const percent = discountPercent(product, rules);
    return percent ? [[product.key, percent]] : [];
  }));
}

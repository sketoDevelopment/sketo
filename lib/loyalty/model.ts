export type Selection = { kind: 'coffee' | 'accessory' | 'equipment'; slug: string; variantId?: string; volumeId?: string; quantity: number };
export type QuoteItem = Selection & { name: string; detail: string; sku: string; price: number; needsQuote?: boolean; eligible: boolean };
export type Quote = { items: QuoteItem[]; subtotal: number; eligibleTotal: number; maximum: number; available: number; percent: number; fingerprint: string };
export type ActionState = { error?: string; success?: string; orderId?: string; quote?: Quote };
export const initialState: ActionState = {};
export const money = (minor: number | string) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(minor) / 100) + ' ₸';
export const statusLabel: Record<string,string> = { pending: 'На рассмотрении', awaiting_customer: 'На согласовании с менеджером', approved: 'Подключён', rejected: 'Отклонено', suspended: 'Приостановлено', confirmed: 'Подтверждён', cancelled: 'Отменён', refunded: 'Возвращён' };
export function maximumSpend(balance: number, reserved: number, eligible: number, subtotal: number, percent: number) {
 if (![balance,reserved,eligible,subtotal,percent].every(Number.isSafeInteger) || reserved < 0 || balance < reserved || eligible < 0 || eligible > subtotal || percent < 1 || percent > 99) throw new Error('Invalid bonus calculation');
 // Whole tenge, always rounded down; percentage applies only to eligible lines.
 return Math.max(0, Math.min(balance-reserved, Number(BigInt(eligible)*BigInt(percent)/BigInt(10000))*100, Math.max(0,subtotal-1)));
}
export function parseSelections(raw: string): Selection[] {
 const rows: unknown = JSON.parse(raw);
 if (!Array.isArray(rows) || !rows.length || rows.length > 100) throw new Error('Некорректная корзина.');
 const keys = new Set<string>();
 return rows.map(row => {
  if (!row || !['coffee','accessory','equipment'].includes(row.kind) || typeof row.slug !== 'string' || !/^[a-z0-9-]{1,200}$/.test(row.slug) || !Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 99) throw new Error('Некорректная позиция.');
  for (const id of [row.variantId,row.volumeId]) if (id !== undefined && (typeof id !== 'string' || id.length > 200)) throw new Error('Некорректный вариант.');
  if (row.kind !== 'accessory' && (row.variantId || row.volumeId)) throw new Error('Некорректный вариант.');
  const result: Selection = {kind:row.kind,slug:row.slug,quantity:row.quantity,...(row.variantId ? {variantId:row.variantId} : {}),...(row.volumeId ? {volumeId:row.volumeId} : {})};
  const key = JSON.stringify([result.kind,result.slug,result.variantId,result.volumeId]);
  if(keys.has(key)) throw new Error('Повторяющаяся позиция.');
  keys.add(key); return result;
 });
}

// Unknown prices are stored as zero only with needsQuote=true; never display them as free.
export const itemPrice = (item: QuoteItem) => item.needsQuote ? 'Цена уточняется' : money(item.price);
export const needsPricing = (items: QuoteItem[]) => items.some(item => item.needsQuote);
export function revisedItems(original: QuoteItem[], quantities: string[], prices: string[]): QuoteItem[] {
 if (quantities.length !== original.length || prices.length !== original.length) throw new Error('Обновите страницу: состав заявки изменился.');
 const items = original.flatMap((item, index) => {
  const quantity = Number(quantities[index]);
  if (!/^\d+$/.test(quantities[index]) || !Number.isInteger(quantity) || quantity < 0 || quantity > 99) throw new Error('Количество: от 0 до 99.');
  if (!quantity) return [];
  if (prices[index].trim() === '' && item.needsQuote) return [{...item, quantity, price: 0, needsQuote: true, eligible: item.kind !== 'coffee' && item.eligible}];
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(prices[index])) throw new Error('Укажите точную цену каждой позиции.');
  const price = Math.round(Number(prices[index]) * 100);
  if (!Number.isSafeInteger(price) || price <= 0) throw new Error('Цена должна быть больше нуля.');
  return [{ ...item, quantity, price, needsQuote: false, eligible: item.kind !== 'coffee' && item.eligible }];
 });
 if (!items.length) throw new Error('В заявке должна остаться хотя бы одна позиция. Для отмены отклоните заявку.');
 const total = items.reduce((n, x) => n + x.price * x.quantity, 0);
 if (!Number.isSafeInteger(total) || total > 9e12) throw new Error('Слишком большая сумма заказа.');
 return items;
}

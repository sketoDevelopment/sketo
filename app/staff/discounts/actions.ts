'use server';
import { revalidatePath, updateTag } from 'next/cache';
import { requireAdmin } from '@/lib/staff-auth';
import { loyaltyDb } from '@/lib/loyalty/database';
import { readDiscountProducts } from '@/lib/discounts/server';
import { type DiscountRule } from '@/lib/discounts/model';
export type DiscountState = { error?: string; success?: string };
export async function saveDiscount(_: DiscountState, form: FormData): Promise<DiscountState> {
  const actor = await requireAdmin();
  const id = String(form.get('id') ?? '');
  const name = String(form.get('name') ?? '').trim();
  const percent = Number(form.get('percent'));
  const scope = String(form.get('scope')) as DiscountRule['scope'];
  const targets = [...new Set(form.getAll('targets').map(String))];
  if (!/^[a-f0-9-]{36}$/i.test(id) || !name || name.length > 120 || !Number.isInteger(percent) || percent < 1 || percent > 99 || !['all','kind','category','product'].includes(scope))
    return { error: 'Укажите название, область действия и целую скидку от 1 до 99%.' };
  try {
    await loyaltyDb(async tx => {
      const products = await readDiscountProducts(tx);
      const allowed = new Set(scope === 'product' ? products.map(p => p.key) : scope === 'category' ? products.flatMap(p => p.categories) : ['coffee','equipment','accessory']);
      if ((scope === 'all' && targets.length) || (scope !== 'all' && (!targets.length || targets.length > 5000 || targets.some(t => !allowed.has(t))))) throw new Error('targets');
      const [before] = await tx`SELECT * FROM public.catalog_discounts WHERE id=${id} FOR UPDATE`;
      const [deleted] = await tx`SELECT id FROM public.catalog_discount_events WHERE discount_id=${id} AND after_value->>'deleted'='true' LIMIT 1`;
      if (deleted) throw new Error('deleted');
      const [after] = await tx`INSERT INTO public.catalog_discounts(id,name,percent,scope,targets,created_by,updated_by)
        VALUES(${id},${name},${percent},${scope},${tx.array(targets)},${actor.userId},${actor.userId})
        ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,percent=EXCLUDED.percent,scope=EXCLUDED.scope,targets=EXCLUDED.targets,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING *`;
      await tx`INSERT INTO public.catalog_discount_events(discount_id,actor_id,before_value,after_value) VALUES(${id},${actor.userId},${before ? tx.json(before) : null},${tx.json(after)})`;
    });
    updateTag('catalog-discounts'); revalidatePath('/staff/discounts');
    return { success: 'Скидка сохранена. Цены на сайте пересчитаны.' };
  } catch { return { error: 'Не удалось сохранить скидку. Проверьте выбранные товары и повторите.' }; }
}
export async function setDiscountEnabled(_: DiscountState, form: FormData): Promise<DiscountState> {
  const actor = await requireAdmin();
  const id = String(form.get('id') ?? ''), enabled = form.get('enabled') === 'true';
  if (!/^[a-f0-9-]{36}$/i.test(id)) return { error: 'Некорректная акция.' };
  try {
    await loyaltyDb(async tx => {
      const [before] = await tx`SELECT * FROM public.catalog_discounts WHERE id=${id} FOR UPDATE`;
      const [deleted] = await tx`SELECT id FROM public.catalog_discount_events WHERE discount_id=${id} AND after_value->>'deleted'='true' LIMIT 1`;
      if (deleted) throw new Error('deleted');
      if (!before) throw new Error('missing');
      if (before.enabled === enabled) return;
      const [after] = await tx`UPDATE public.catalog_discounts SET enabled=${enabled},updated_by=${actor.userId},updated_at=now() WHERE id=${id} RETURNING *`;
      await tx`INSERT INTO public.catalog_discount_events(discount_id,actor_id,before_value,after_value) VALUES(${id},${actor.userId},${tx.json(before)},${tx.json(after)})`;
    });
    updateTag('catalog-discounts'); revalidatePath('/staff/discounts');
    return { success: enabled ? 'Акция включена.' : 'Акция выключена.' };
  } catch { return { error: 'Не удалось изменить акцию. Обновите страницу и проверьте её состояние.' }; }
}

export async function setSaleBannerEnabled(_: DiscountState, form: FormData): Promise<DiscountState> {
  const actor = await requireAdmin();
  const value = form.get('enabled');
  if (value !== 'true' && value !== 'false') return { error: 'Некорректное состояние баннера.' };
  try {
    await loyaltyDb(async tx => {
      await tx`UPDATE public.catalog_promotion_settings SET banner_enabled=${value === 'true'},updated_by=${actor.userId},updated_at=now() WHERE id=true`;
    });
    updateTag('sale-banner-settings');
    revalidatePath('/');
    revalidatePath('/staff/discounts');
    return { success: value === 'true' ? 'Баннер включён на главной.' : 'Баннер скрыт. Скидки продолжают действовать.' };
  } catch { return { error: 'Не удалось сохранить настройку баннера.' }; }
}

export async function savePromotionSettings(_: DiscountState, form:FormData):Promise<DiscountState> {
  const actor=await requireAdmin();
  const block=String(form.get('block'));
  if(!['banner','featured'].includes(block))return {error:'Неизвестный блок.'};
  const enabled=form.get('enabled')==='on';
  const period=String(form.get('period') ?? 'week');
  const key=String(form.get('product') ?? '') || null;
  const date=(name:string) => {
    const value=String(form.get(name) ?? '');
    if(!value)return null;
    // Staff enters Kazakhstan local time; never depend on the browser/server timezone.
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error('date');
    const parsed=new Date(value+'+05:00');
    if(!Number.isFinite(parsed.getTime()))throw new Error('date');
    return parsed.toISOString();
  };
  try {
    const start=date('starts'),end=date('ends');
    if(start && end && start>=end)return {error:'Окончание показа должно быть позже начала.'};
    if(!['day','week'].includes(period))return {error:'Выберите товар дня или недели.'};
    await loyaltyDb(async tx=>{
      if(block==='featured' && enabled && key && !(await readDiscountProducts(tx,true)).some(product=>product.key===key))throw new Error('product');
      if(block==='banner') await tx`UPDATE public.catalog_promotion_settings SET banner_enabled=${enabled},banner_starts_at=${start},banner_ends_at=${end},updated_by=${actor.userId},updated_at=now() WHERE id=true`;
      else await tx`UPDATE public.catalog_promotion_settings SET featured_enabled=${enabled},featured_key=${key},featured_period=${period},featured_starts_at=${start},featured_ends_at=${end},updated_by=${actor.userId},updated_at=now() WHERE id=true`;
    });
    updateTag('sale-banner-settings');revalidatePath('/');revalidatePath('/staff/discounts');
    return {success:'Настройки показа сохранены. Цены и скидки не изменены.'};
  }catch{return {error:'Не удалось сохранить. Проверьте товар и даты показа.'};}
}

export async function deleteDiscount(_: DiscountState, form: FormData): Promise<DiscountState> {
  const actor = await requireAdmin();
  const id = String(form.get('id') ?? '');
  if (!/^[a-f0-9-]{36}$/i.test(id) || form.get('confirm') !== 'delete') return { error: 'Подтвердите удаление акции.' };
  try {
    await loyaltyDb(async tx => {
      const [before] = await tx`SELECT * FROM public.catalog_discounts WHERE id=${id} FOR UPDATE`;
      if (!before) return;
      const [deleted] = await tx`SELECT id FROM public.catalog_discount_events WHERE discount_id=${id} AND after_value->>'deleted'='true' LIMIT 1`;
      if (deleted) return;
      await tx`UPDATE public.catalog_discounts SET enabled=false,updated_by=${actor.userId},updated_at=now() WHERE id=${id}`;
      await tx`INSERT INTO public.catalog_discount_events(discount_id,actor_id,before_value,after_value) VALUES(${id},${actor.userId},${tx.json(before)},${tx.json({...before,enabled:false,deleted:true})})`;
    });
    updateTag('catalog-discounts');
    revalidatePath('/staff/discounts');
    return { success: 'Акция удалена.' };
  } catch { return { error: 'Не удалось удалить акцию. Обновите страницу и повторите.' }; }
}

import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/staff-auth';
import { loyaltyDb } from '@/lib/loyalty/database';
import { readDiscountProducts, readRules, readPromotionSettings } from '@/lib/discounts/server';
import { discountPercent } from '@/lib/discounts/model';
import DiscountForm, { DiscountToggle, DiscountDelete, NewDiscountForm } from './DiscountForm';
import PromotionSettingsForm from './PromotionSettingsForm';
import styles from './discounts.module.css';
export const metadata = { title: 'Скидки — Sketo' };
export default async function DiscountsPage() {
  await requireAdmin();
  const {products,promotionProducts,rules,promotionSettings} = await loyaltyDb(async tx => ({promotionProducts:await readDiscountProducts(tx,true),promotionSettings:await readPromotionSettings(tx),products:await readDiscountProducts(tx),rules:await readRules(tx)}));
  return <main className={styles.page}><header><p>B2B / УПРАВЛЕНИЕ КАТАЛОГОМ</p><h1>Скидки и акции</h1><p>Снижайте цены сразу для всего раздела или только для выбранных товаров. Исходные цены сохраняются.</p></header>
    <PromotionSettingsForm block="banner" settings={promotionSettings} products={promotionProducts}/>
    <PromotionSettingsForm block="featured" settings={promotionSettings} products={promotionProducts}/>
    <section className={styles.card}><h2>Новая акция</h2><NewDiscountForm id={randomUUID()} products={products}/></section>
    <section><h2>Ваши акции</h2><p>При пересечении акций действует наибольшая скидка. Скидки не суммируются. Созданные заказы не пересчитываются.</p>
      {!rules.length && <p className={styles.card}>Акций пока нет.</p>}
      {rules.map(rule => <article key={rule.id} className={styles.card}><div className={styles.heading}><div><h3>{rule.name}</h3><p>{rule.enabled ? 'Действует' : 'Выключена'} · Товаров в области: {products.filter(p => discountPercent(p,[{...rule,enabled:true}]) > 0).length}</p></div><strong className={styles.percent}>−{rule.percent}%</strong></div><div className={styles.discountActions}><DiscountToggle rule={rule}/><DiscountDelete rule={rule}/></div><details><summary>Изменить условия</summary><DiscountForm id={rule.id} rule={rule} products={products}/></details></article>)}
    </section></main>;
}

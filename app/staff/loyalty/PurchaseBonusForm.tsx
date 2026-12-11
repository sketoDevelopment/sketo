'use client';
import { useState } from 'react';
import ActionForm from '@/app/account/partner/ActionForm';
import { adjustBalance } from './actions';
import { money } from '@/lib/loyalty/model';
import styles from './loyalty.module.css';

export default function PurchaseBonusForm({userId, requestKey, percent, orderId, equipment = ''}: {
 userId: string; requestKey: string; percent: number; orderId?: string; equipment?: string;
}) {
 const [paid, setPaid] = useState('');
 const [override, setOverride] = useState<string | null>(null);
 const suggested = Math.floor(Math.max(0, Number(paid) || 0) * percent / 100);
 return <ActionForm lockOnSuccess action={adjustBalance} label="Подтвердить оплату и начислить бонусы">
  <input type="hidden" name="userId" value={userId}/><input type="hidden" name="key" value={requestKey}/><input type="hidden" name="mode" value="purchase"/>
  {orderId ? <input type="hidden" name="orderId" value={orderId}/> : <label className={styles.programToggle}><input type="checkbox" name="externalPurchase" required/><span>Это отдельная покупка вне сайта, без заявки. Возврат этих бонусов оформляется корректировкой баланса.</span></label>}
  <label>Фактически оплачено за оборудование, ₸<input name="amount" type="number" min="0.01" step="0.01" required value={paid} onChange={e=>{setPaid(e.target.value);setOverride(null);}}/></label>
  <label>Начислить бонусов, ₸<input name="award" type="number" min="1" step="1" required value={override ?? String(suggested)} onChange={e=>setOverride(e.target.value)}/><small>По ставке {percent}%: {money(suggested*100)}. Можно изменить вручную.</small></label>
  <label>Номер документа об оплате<input name="reference" required maxLength={200} placeholder="Например, Астана/счёт-123"/></label>
  <label>Оплаченное оборудование<input name="equipment" required maxLength={500} defaultValue={equipment}/></label>
  <label>Основание / комментарий<input name="reason" required maxLength={2000} placeholder="Оплата получена; причина изменения бонусов, если есть"/></label>
  <p className={styles.note}>Укажите только денежную оплату оборудования, без кофе, аксессуаров и части, покрытой бонусами. Начисляйте после получения оплаты.</p>
 </ActionForm>;
}

'use client';
import { useState } from 'react';
import ActionForm from './ActionForm';
import PartnerText from './PartnerText';
import { acceptRevisedOrder } from './actions';
import { money } from '@/lib/loyalty/model';
import styles from './partner.module.css';

export default function OrderApproval({ id, revision, subtotal, maximum, bonus }: { id:string; revision:number; subtotal:number; maximum:number; bonus:number }) {
 const [value,setValue]=useState(String(Math.min(bonus,maximum)/100));
 const spend=Math.round(Number(value||0)*100);
 const valid=Number.isSafeInteger(spend)&&spend>=0&&spend<=maximum;
 return <ActionForm localized action={acceptRevisedOrder} label="Подтвердить изменения и заказ">
 <input type="hidden" name="orderId" value={id}/><input type="hidden" name="revision" value={revision}/>
 <label><PartnerText>Использовать бонусы, ₸</PartnerText><input name="bonus" type="number" min="0" max={maximum/100} step="0.01" required value={value} onChange={e=>setValue(e.target.value)}/><small><PartnerText>Можно использовать до</PartnerText> {money(maximum)}</small></label>
 <div className={styles.stats}><div><PartnerText>Сумма:</PartnerText><strong>{money(subtotal)}</strong></div><div><PartnerText>Бонусы:</PartnerText><strong>{valid?money(spend):'—'}</strong></div><div><PartnerText>Доплата:</PartnerText><strong>{valid?money(subtotal-spend):'—'}</strong></div></div>
 <p><PartnerText>Подтверждая заказ, вы соглашаетесь с обновлёнными ценами и составом. Выбранные бонусы будут списаны.</PartnerText></p>
 </ActionForm>;
}

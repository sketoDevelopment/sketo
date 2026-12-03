import ActionForm from '@/app/account/partner/ActionForm';
import { processOrder } from './actions';
import LoyaltySelect from './LoyaltySelect';
import styles from './loyalty.module.css';

export default function OrderDecision({ id, revision, status, bonus }: {
 id: string; revision: number; status: string; bonus: number;
}) {
 if (!['pending', 'awaiting_customer', 'confirmed'].includes(status)) return null;
 const confirmed = status === 'confirmed';
 const content = <div className={styles.orderDecision}>
  <h4>{confirmed ? 'Возврат бонусов' : 'Решение по заявке'}</h4>
  <p className={styles.note}>{confirmed ? 'Возврат восстановит списанные бонусы и отменит начисление за оплату этого заказа. Если начисленные бонусы уже потрачены, сначала потребуется урегулировать баланс. Возврат денег согласуйте отдельно.' : 'Примите заявку, чтобы начать работу с клиентом. Цены, оплату и доставку согласуйте в WhatsApp. Принятие заявки не начисляет бонусы и не означает получение оплаты.'}</p>
  <ActionForm action={processOrder} label="Сохранить решение">
   <input name="orderId" type="hidden" value={id}/><input name="revision" type="hidden" value={revision}/>
   <LoyaltySelect name="decision" label="Решение по заказу" defaultValue={confirmed ? 'refunded' : 'confirmed'} options={confirmed ? [{value:'refunded',label:'Полный возврат бонусов'}] : [{value:'confirmed',label:bonus > 0 ? 'Подтвердить и списать бонусы' : 'Принять заявку'},{value:'rejected',label:'Отклонить и освободить резерв'}]}/>
   <label>Комментарий клиенту<textarea name="note" required maxLength={2000} placeholder="Результат проверки и дальнейшие действия"/></label>
  </ActionForm>
 </div>;
 return confirmed ? <details><summary>Отменить принятый заказ / вернуть списанные бонусы</summary>{content}</details> : content;
}

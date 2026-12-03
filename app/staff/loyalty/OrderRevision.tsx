import { type QuoteItem } from '@/lib/loyalty/model';
import ActionForm from '@/app/account/partner/ActionForm';
import { reviseOrder } from './actions';
import styles from './loyalty.module.css';

export default function OrderRevision({ id, revision, items, bonus }: { id:string; revision:number; items:QuoteItem[]; bonus:number }) {
 return <details><summary>Изменить заказ / списать бонусы</summary><p className={styles.note}>Изменения согласуйте с клиентом в WhatsApp. Количество 0 удаляет позицию. Неизвестную цену можно оставить пустой. Для списания бонусов нужны итоговые цены; кофе в списании не участвует. Повторное подтверждение клиента на сайте не требуется.</p>
 <ActionForm action={reviseOrder} label="Сохранить изменения">
 <input type="hidden" name="orderId" value={id}/><input type="hidden" name="revision" value={revision}/>
 <div className={styles.revisionItems}>{items.map((item,i)=><div key={i} className={styles.revisionItem}><div><strong>{item.name}</strong><p>{item.detail} {item.sku}</p>{item.needsQuote&&<small>Нужно согласовать цену</small>}</div><label>Количество<input type="number" name="quantity" min="0" max="99" step="1" required defaultValue={item.quantity}/></label><label>Цена за единицу, ₸<input type="number" name="price" min="0.01" step="0.01" defaultValue={item.needsQuote?'':item.price/100}/></label></div>)}</div>
 <label>Согласовано списание бонусов, ₸<input name="bonus" type="number" min="0" step="1" required defaultValue={bonus/100}/></label>
 <label>Что изменилось / комментарий клиенту<textarea name="note" required maxLength={2000}/></label>
 </ActionForm></details>;
}

import { money, itemPrice, needsPricing, type QuoteItem } from '@/lib/loyalty/model';
import styles from './loyalty.module.css';

type Props = {
 contact: { company_name?: string; full_name?: string; phone?: string; bin?: string };
 city: string;
 createdAt: string | Date;
 items: QuoteItem[];
 subtotal: number;
 bonus: number;
 note?: string;
};

export default function OrderSummary({ contact, city, createdAt, items, subtotal, bonus, note }: Props) {
 const unresolved = needsPricing(items);
 return <>
  <dl className={styles.orderMeta}>
   <div><dt>Компания / БИН</dt><dd>{contact.company_name || '—'}<small>{contact.bin || '—'}</small></dd></div>
   <div><dt>Контакт</dt><dd>{contact.full_name || '—'}{contact.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>}</dd></div>
   <div><dt>Город</dt><dd>{city === 'astana' ? 'Астана' : 'Алматы'}</dd></div>
   <div><dt>Дата заявки · Астана</dt><dd>{new Date(createdAt).toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', dateStyle: 'short', timeStyle: 'short' })}</dd></div>
  </dl>
  <div className={styles.scroll}>
   <table className={styles.orderTable}>
    <caption>Состав заказа</caption>
    <thead><tr><th scope="col">Товар</th><th scope="col">Кол-во</th><th scope="col">Цена / шт.</th><th scope="col">Сумма</th></tr></thead>
    <tbody>{items.map((item, index) => <tr key={index}>
     <td><strong>{item.name}</strong><small>{[item.detail, item.sku && `Артикул: ${item.sku}`].filter(Boolean).join(' · ')}</small>{item.kind === 'coffee' && <small>Розничная цена · без бонусов</small>}</td>
     <td>{item.quantity}</td><td>{itemPrice(item)}</td><td>{item.needsQuote ? 'Уточняется' : money(item.price * item.quantity)}</td>
    </tr>)}</tbody>
   </table>
  </div>
  <dl className={styles.orderTotals}>
   <div><dt>{unresolved ? 'Известная часть суммы' : 'Сумма заказа'}</dt><dd>{money(subtotal)}</dd></div>
   <div><dt>Бонусы по заявке</dt><dd>{money(bonus)}</dd></div>
   <div><dt>К оплате деньгами</dt><dd>{unresolved ? 'После согласования' : money(subtotal - bonus)}</dd></div>
  </dl>
  {unresolved && <p className={styles.pricingNotice}>Есть товары с ценой по запросу. Заявку можно принять сразу. Итоговые цены согласуйте в WhatsApp и при необходимости внесите через «Изменить заказ / списать бонусы».</p>}
  {note && <div className={styles.customerNote}><span>Комментарий клиента</span><p>{note}</p></div>}
 </>;
}

'use client';
import { useActionState, useState } from 'react';
import type { PromotionSettings } from '@/lib/discounts/promotions';
import type { DiscountProduct } from '@/lib/discounts/model';
import { savePromotionSettings } from './actions';
import EditorSelect from '../accessories/EditorSelect';
import PromotionDateTime from './PromotionDateTime';
import styles from './discounts.module.css';
function localDate(value:string|null) {return value ? new Date(Date.parse(value)+5*3600000).toISOString().slice(0,16) : '';}
export default function PromotionSettingsForm({settings,products,block}:{settings:PromotionSettings;products:DiscountProduct[];block:'banner'|'featured'}) {
 const [state,action,pending]=useActionState(savePromotionSettings,{});
 const [key,setKey]=useState(settings.featured_key ?? '');
 const [period,setPeriod]=useState(settings.featured_period);
 const [query,setQuery]=useState('');
 const featured=block==='featured';
 const options=products.filter(p=>p.key===key || `${p.name} ${p.key}`.toLowerCase().includes(query.toLowerCase())).map(p=>({value:p.key,label:p.name}));
 return <section className={styles.card}><h2>{featured?'Товар дня / недели':'Общий баннер акции'}</h2>
 <p>{featured?'Компактный блок перед каталогом. Фото и цены берутся из карточки выбранного товара.':'Светлый полноэкранный баннер после цитаты. Кнопка ведёт на все предложения со скидками.'}</p>
 <form action={action} className={styles.form}><input type="hidden" name="block" value={block}/>
 <label className={styles.promoSwitch}><input type="checkbox" name="enabled" defaultChecked={featured?settings.featured_enabled:settings.banner_enabled}/>Показывать блок на главной</label>
 {featured&&<><input type="hidden" name="product" value={key}/><input type="hidden" name="period" value={period}/>
 <EditorSelect label="Название блока" value={period} onChange={value=>setPeriod(value as 'day'|'week')} options={[{value:'day',label:'Товар дня'},{value:'week',label:'Товар недели'}]}/>
 <label>Найти товар<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Название или адрес товара"/></label>
 <EditorSelect label="Продвигаемый товар" value={key} onChange={setKey} options={[{value:'',label:'Автоматически — приоритет товарам со скидкой'},...options]}/>
 <p>Скрытый или недоступный товар не показывается. «День / неделя» — подпись блока; срок задаётся ниже.</p></>}
 <div className={styles.promotionDates}><PromotionDateTime name="starts" label="Начало показа" initial={localDate(featured?settings.featured_starts_at:settings.banner_starts_at)}/><PromotionDateTime name="ends" label="Окончание показа" initial={localDate(featured?settings.featured_ends_at:settings.banner_ends_at)}/></div>
 <p>Время Казахстана (UTC+5). Пустые даты — без ограничения срока. Отключение блока не отменяет скидки.</p>
 <button className={styles.action} disabled={pending}>{pending?'Сохраняем…':'Сохранить показ'}</button><p role="status" className={styles.feedback}>{state.error||state.success}</p>
 </form></section>;
}

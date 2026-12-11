'use client';
import { useActionState, useState } from 'react';
import { discountPercent, type DiscountProduct, type DiscountRule } from '@/lib/discounts/model';
import { categoryLabel } from '@/app/accessories/model';
import { equipmentTypeLabels, type EquipmentType } from '@/app/catalog/equipment/equipment-data';
import EditorSelect from '../accessories/EditorSelect';
import { saveDiscount, setDiscountEnabled, deleteDiscount } from './actions';
import styles from './discounts.module.css';
const kindNames: Record<string,string> = { accessory: 'Аксессуары', equipment: 'Оборудование', coffee: 'Кофе' };
function categoryName(key: string) {
  const [kind, category] = key.split(':');
  const text = kind === 'accessory' ? categoryLabel(category,'ru') : kind === 'equipment' ? equipmentTypeLabels.ru[category as EquipmentType] ?? category : ({profiles:'Профили',decaf:'Без кофеина',microlot:'Микролоты'} as Record<string,string>)[category] ?? category;
  return `${kindNames[kind]} · ${text}`;
}
export function DiscountToggle({ rule }: { rule: DiscountRule }) {
  const [state, action, pending] = useActionState(setDiscountEnabled, {});
  return <form action={action}><input type="hidden" name="id" value={rule.id}/><input type="hidden" name="enabled" value={String(!rule.enabled)}/><button className={styles.action} disabled={pending}>{pending ? 'Сохраняем…' : rule.enabled ? 'Выключить акцию' : 'Включить акцию'}</button><p role="status">{state.error || state.success}</p></form>;
}
export function NewDiscountForm({ id, products }: { id:string; products:DiscountProduct[] }) {
  const [draftId, setDraftId] = useState(id);
  return <DiscountForm key={draftId} id={draftId} products={products} onCreateAnother={() => setDraftId(crypto.randomUUID())}/>;
}
export default function DiscountForm({ id, products, rule, onCreateAnother }: { id: string; products: DiscountProduct[]; rule?: DiscountRule; onCreateAnother?: () => void }) {
  const [state, action, pending] = useActionState(saveDiscount, {});
  const [formId] = useState(id);
  const [scope, setScope] = useState<DiscountRule['scope']>(rule?.scope ?? 'kind');
  const [targets, setTargets] = useState(rule?.targets ?? ['accessory']);
  const [percent, setPercent] = useState(rule?.percent ?? 10);
  const [query, setQuery] = useState('');
  const options = scope === 'kind' ? Object.entries(kindNames).map(([value,label]) => ({value,label}))
    : scope === 'category' ? [...new Set(products.flatMap(p => p.categories))].map(value => ({value,label:categoryName(value)}))
    : products.map(p => ({value:p.key,label:`${kindNames[p.kind]} · ${p.name}`}));
  const selected = new Set(targets);
  const preview = { id, name:'', percent, scope, targets, enabled:true };
  const count = products.filter(p => discountPercent(p,[preview]) > 0).length;
  if (state.success && onCreateAnother) return <div className={styles.form}><p role="status">{state.success}</p><button type="button" className={styles.action} onClick={onCreateAnother}>Создать ещё одну акцию</button></div>;
  return <form action={action} className={styles.form}>
    <input type="hidden" name="id" value={formId}/><input type="hidden" name="scope" value={scope}/>
    {targets.map(target => <input key={target} type="hidden" name="targets" value={target}/>)}
    <div className={styles.fields}>
      <label>Название акции<input name="name" required maxLength={120} defaultValue={rule?.name} placeholder="Например, декабрьская акция"/></label>
      <label>Скидка, %<input name="percent" type="number" min="1" max="99" step="1" required value={percent} onChange={e => setPercent(Number(e.target.value))}/></label>
    </div>
    <div><span className={styles.fieldLabel}>К чему применить</span><EditorSelect label="К чему применить" value={scope} onChange={value => { setScope(value as DiscountRule['scope']); setTargets([]); setQuery(''); }} options={[
      {value:'kind',label:'Разделы каталога'}, {value:'category',label:'Категории товаров'}, {value:'product',label:'Отдельные товары'}, {value:'all',label:'Весь каталог'},
    ]}/></div>
    {scope !== 'all' && <fieldset className={styles.selection}><legend>Выберите {scope === 'product' ? 'товары' : scope === 'kind' ? 'разделы' : 'категории'} · выбрано {targets.length}</legend>
      {scope !== 'kind' && <input type="search" aria-label="Поиск" placeholder="Поиск по названию" value={query} onChange={e => setQuery(e.target.value)}/>}
      <div className={styles.options}>{options.filter(o => o.label.toLowerCase().includes(query.toLowerCase())).map(option => <label key={option.value}><input type="checkbox" checked={selected.has(option.value)} onChange={e => setTargets(e.target.checked ? [...targets,option.value] : targets.filter(t => t !== option.value))}/>{option.label}</label>)}</div>
    </fieldset>}
    <div className={styles.preview}><strong>−{percent || 0}%</strong><span>Товаров в выбранной области: {count}. Все цвета и объёмы входят в акцию. Цена по запросу не меняется.</span></div>
    <button className={styles.action} disabled={pending || !count || percent < 1 || percent > 99}>{pending ? 'Сохраняем…' : rule ? 'Сохранить изменения' : 'Применить скидку'}</button>
    <p className={styles.feedback} role="status">{state.error || state.success}</p>
  </form>;
}

export function DiscountDelete({ rule }: { rule: DiscountRule }) {
  const [confirming,setConfirming]=useState(false);
  const [state,action,pending]=useActionState(deleteDiscount,{});
  if (!confirming) return <button type="button" className={styles.deleteButton} onClick={()=>setConfirming(true)}>Удалить акцию</button>;
  return <form action={action} className={styles.deleteConfirm}>
    <input type="hidden" name="id" value={rule.id}/><input type="hidden" name="confirm" value="delete"/>
    <p>Удалить «{rule.name}»? Акция исчезнет из списка и перестанет влиять на цены. Другие скидки продолжат действовать. Восстановления из панели нет.</p>
    <div><button className={styles.deleteButton} disabled={pending}>{pending?'Удаляем…':'Да, удалить'}</button><button type="button" className={styles.action} disabled={pending} onClick={()=>setConfirming(false)}>Отмена</button></div>
    <p role="status">{state.error||state.success}</p>
  </form>;
}

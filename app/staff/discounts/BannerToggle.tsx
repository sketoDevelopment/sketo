'use client';
import { useActionState } from 'react';
import { setSaleBannerEnabled } from './actions';
import styles from './discounts.module.css';
export default function BannerToggle({ enabled }: { enabled:boolean }) {
  const [state, action, pending] = useActionState(setSaleBannerEnabled, {});
  return <section className={styles.card}>
    <div className={styles.heading}><div><h2>Баннер на главной</h2><p>{enabled ? 'Включён — показывается после блока с цитатой.' : 'Выключен — не показывается посетителям.'}</p></div></div>
    <p>Управляет только показом баннера. Скидки в каталоге и корзине действуют независимо от него.</p>
    <form action={action}><input type="hidden" name="enabled" value={String(!enabled)}/>
      <button className={styles.action} role="switch" aria-checked={enabled} aria-label="Баннер на главной" disabled={pending}>{pending ? 'Сохраняем…' : enabled ? 'Выключить баннер' : 'Включить баннер'}</button>
      <p role="status" className={styles.feedback}>{state.error || state.success}</p>
    </form>
  </section>;
}

'use client';
import { useActionState, type ReactNode } from 'react';
import { initialState, type ActionState } from '@/lib/loyalty/model';
import { usePartnerTranslation } from './PartnerText';
import styles from './partner.module.css';
export default function ActionForm({action,children,label,localized = false, lockOnSuccess = false}:{action:(state:ActionState,form:FormData)=>Promise<ActionState>;children?:ReactNode;label:string;localized?:boolean;lockOnSuccess?:boolean}) {
 const translate = usePartnerTranslation();
 const t = (text: string) => localized ? translate(text) : text;
 const [state,submit,pending]=useActionState(action,initialState);
 return <form action={submit} className={styles.form}><fieldset disabled={pending || (lockOnSuccess && Boolean(state.success))}>{children}<button type="submit">{pending?t('Сохранение…'):t(label)}</button></fieldset>{state.error&&<p role="alert">{t(state.error)}</p>}{state.success&&<p role="status">{t(state.success)} <a href="">{t("Обновить страницу")}</a></p>}</form>;
}

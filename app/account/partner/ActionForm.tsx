'use client';
import { useActionState, type ReactNode } from 'react';
import { initialState, type ActionState } from '@/lib/loyalty/model';
import styles from './partner.module.css';
export default function ActionForm({action,children,label}:{action:(state:ActionState,form:FormData)=>Promise<ActionState>;children?:ReactNode;label:string}) {
 const [state,submit,pending]=useActionState(action,initialState);
 return <form action={submit} className={styles.form}><fieldset disabled={pending || Boolean(state.success)}>{children}<button type="submit">{pending?'Сохранение…':label}</button></fieldset>{state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success} <a href="">Обновить страницу</a></p>}</form>;
}

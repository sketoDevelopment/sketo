'use client';
import { useEffect, useRef, useState } from 'react';
import styles from './discounts.module.css';
const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const pad=(n:number)=>String(n).padStart(2,'0');
export default function PromotionDateTime({name,label,initial}:{name:'starts'|'ends';label:string;initial:string}) {
 const [value,setValue]=useState(initial);
 const [open,setOpen]=useState(false);
 const [month,setMonth]=useState(()=>{const d=initial?new Date(`${initial.slice(0,10)}T12:00:00`):new Date();return new Date(d.getFullYear(),d.getMonth(),1);});
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[open]);
 const selected=value.slice(0,10);
 const time=value.slice(11)||'09:00';
 const start=(month.getDay()+6)%7;
 const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 const cells=Array.from({length:start+days},(_,i)=>i-start+1);
 const date=(day:number)=>`${month.getFullYear()}-${pad(month.getMonth()+1)}-${pad(day)}`;
 const choose=(day:number)=>{setValue(`${date(day)}T${time}`);setOpen(false);};
 const move=(offset:number)=>setMonth(current=>new Date(current.getFullYear(),current.getMonth()+offset,1));
 return <div className={styles.dateField} ref={root}>
   <span className={styles.fieldLabel}>{label}</span>
   <input type="hidden" name={name} value={value}/>
   <div className={styles.dateControls}>
     <button type="button" className={styles.dateTrigger} aria-label={`${label}: ${selected?selected.split('-').reverse().join('.'):'выберите дату'}`} aria-expanded={open} aria-haspopup="dialog" onClick={()=>setOpen(!open)}>{selected?selected.split('-').reverse().join('.'):'Выберите дату'}<span aria-hidden="true">▦</span></button>
     <input className={styles.timeInput} type="text" inputMode="numeric" pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5} required={Boolean(selected)} aria-label={`${label}: время, часы и минуты`} placeholder="09:00" value={value?time:''} onChange={event=>{const next=event.target.value;if(selected)setValue(`${selected}T${next}`);}} disabled={!selected}/>
   </div>
   {open&&<div className={styles.calendar} role="dialog" aria-label={`${label}: календарь`}>
     <div className={styles.calendarHead}><button type="button" onClick={()=>move(-1)} aria-label="Предыдущий месяц">←</button><strong>{months[month.getMonth()]} {month.getFullYear()}</strong><button type="button" onClick={()=>move(1)} aria-label="Следующий месяц">→</button></div>
     <div className={styles.calendarGrid}>{weekdays.map(day=><span className={styles.weekday} key={day}>{day}</span>)}{cells.map((day,i)=>day>0?<button type="button" key={i} className={selected===date(day)?styles.selectedDay:undefined} aria-label={`${day} ${months[month.getMonth()]} ${month.getFullYear()}`} aria-pressed={selected===date(day)} onClick={()=>choose(day)}>{day}</button>:<span key={i}/>)}</div>
     <div className={styles.calendarFooter}><button type="button" onClick={()=>{setValue('');setOpen(false);}}>Очистить</button><button type="button" onClick={()=>{const now=new Date();setMonth(new Date(now.getFullYear(),now.getMonth(),1));setValue(`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${time}`);setOpen(false);}}>Сегодня</button></div>
   </div>}
 </div>;
}

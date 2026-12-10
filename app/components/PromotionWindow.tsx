'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { promotionVisible } from '@/lib/discounts/promotions';
export default function PromotionWindow({start,end,initialNow,children}:{start:string|null;end:string|null;initialNow:number;children:ReactNode}) {
 const [now,setNow]=useState(initialNow);
 useEffect(()=>{
   let timer:ReturnType<typeof setTimeout>;
   const update=()=>{
     const time=Date.now();setNow(time);clearTimeout(timer);
     const boundary=[start,end].filter(Boolean).map(value=>Date.parse(value!)).filter(value=>value>time);
     if(boundary.length)timer=setTimeout(update,Math.min(Math.min(...boundary)-time,2147483647));
   };
   update();window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);
   return ()=>{clearTimeout(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};
 },[start,end]);
 return promotionVisible(true,start,end,now)?children:null;
}

'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import type { DiscountMap } from '@/lib/discounts/model';
const Context = createContext<DiscountMap | null>(null);
const EMPTY: DiscountMap = {};
export const useDiscountsAvailable = () => useContext(Context) !== null;
export const useDiscounts = () => useContext(Context) ?? EMPTY;
export default function DiscountProvider({ initial, children }: { initial: DiscountMap | null; children: React.ReactNode }) {
  const [latest, setLatest] = useState<{ initial: DiscountMap | null; value: DiscountMap } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    const refresh = async () => {
      if (document.hidden || running) return;
      running = true;
      try {
        const response = await fetch('/api/discounts', { cache: 'no-store', signal: controller.signal });
        if (response.ok) setLatest({ initial, value: await response.json() });
      } catch { /* Keep the last confirmed prices on a temporary connection failure. */ }
      finally { running = false; }
    };
    if (initial === null) void refresh();
    const interval = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); controller.abort(); };
  }, [initial]);
  return <Context.Provider value={latest?.initial === initial ? latest.value : initial}>{children}</Context.Provider>;
}

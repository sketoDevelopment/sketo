import { redirect } from 'next/navigation';
import { checkoutAccess } from '@/lib/loyalty/checkout-access';
import AccountShell from '../../AccountShell';
import PartnerCheckout from './PartnerCheckout';
export const metadata={title:'Заявка партнёра — Sketo',robots:{index:false,follow:false}};
export default async function Page() { const access=await checkoutAccess();if(access==='guest')redirect('/account/login?next=checkout');if(access!=='approved')redirect('/account?tab=partner');return <AccountShell><PartnerCheckout/></AccountShell>; }

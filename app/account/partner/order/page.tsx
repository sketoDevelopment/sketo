import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AccountShell from '../../AccountShell';
import PartnerCheckout from './PartnerCheckout';
export const metadata={title:'Заявка партнёра — Sketo',robots:{index:false,follow:false}};
export default async function Page() { const client=await createClient();const {data:{user}}=await client.auth.getUser();if(!user)redirect('/account/login');return <AccountShell><PartnerCheckout/></AccountShell>; }

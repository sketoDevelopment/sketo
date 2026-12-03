import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { loyaltyDb } from './database';

export async function checkoutAccess() {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') throw error;
  if (!user) return 'guest' as const;
  return loyaltyDb(async tx => {
    const [account] = await tx`SELECT status FROM public.loyalty_accounts WHERE user_id=${user.id}`;
    return account?.status === 'approved' ? 'approved' as const
      : account?.status === 'pending' ? 'pending' as const : 'retail' as const;
  });
}

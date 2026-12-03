import { checkoutAccess } from '@/lib/loyalty/checkout-access';

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    return Response.json({ status: await checkoutAccess() }, { headers });
  } catch {
    return Response.json({ status: 'error' }, { status: 503, headers });
  }
}

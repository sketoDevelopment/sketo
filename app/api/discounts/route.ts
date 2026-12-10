import { getDiscountMap } from '@/lib/discounts/server';
export async function GET() {
  return Response.json(await getDiscountMap(), { headers: { 'Cache-Control': 'no-store' } });
}

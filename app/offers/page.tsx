import { getSaleProducts } from '@/app/components/HomeSaleBannerData';
import { getInitialLanguage } from '@/app/components/getInitialLanguage';
import OffersClient from './OffersClient';
export const metadata = { title: 'Особые предложения — Sketo' };
export default async function OffersPage() {
  const [products,language] = await Promise.all([getSaleProducts(),getInitialLanguage()]);
  return <OffersClient products={products} initialLanguage={language}/>;
}

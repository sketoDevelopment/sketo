import type { Metadata } from 'next';
import { getInitialLanguage } from '../components/getInitialLanguage';
import LinksPageClient from './LinksPageClient';

export const metadata: Metadata = {
  title: 'Sketo — Your coffee partner',
  description: 'Sketo: кофе, оборудование, аксессуары и обучение. Адреса и WhatsApp в Астане и Алматы.',
  alternates: { canonical: '/links' },
  openGraph: { title: 'Sketo — Your coffee partner', images: ['/photo/links/coffee-bar.webp'] },
};

export default async function LinksPage() {
  return <LinksPageClient initialLanguage={await getInitialLanguage()} />;
}

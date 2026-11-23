import type { Metadata } from "next";
import { getInitialLanguage } from "../components/getInitialLanguage";
import ContactsPageClient from "./ContactsPageClient";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getInitialLanguage();
  return {
    title: "Sketo Contacts",
    description: language === "kz" ? "Астана мен Алматыдағы Sketo Coffee Company байланыс ақпараты." : language === "en" ? "Sketo Coffee Company locations in Astana and Almaty." : "Адреса и контакты Sketo Coffee Company в Астане и Алматы.",
  };
}

export default async function ContactsPage() {
  const initialLanguage = await getInitialLanguage();

  return <ContactsPageClient initialLanguage={initialLanguage} />;
}

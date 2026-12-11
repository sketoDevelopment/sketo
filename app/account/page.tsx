import { Suspense } from "react";
import type { Metadata } from "next";
import PartnerContent from "./partner/PartnerContent";
import AccountClient from "./AccountClient";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { emptyProfile, type CustomerProfile } from "@/lib/customer-profile";

export const metadata: Metadata = {
  title: "Кабинет партнёра | Sketo",
  robots: { index: false, follow: false },
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string; ordersPage?: string | string[] }> }) {
  const { tab, ordersPage } = await searchParams;
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect("/account/login");
  const { data: profile, error: profileError } = await client.from("customer_profiles")
    .select("full_name,phone,account_type,company_name,bin").eq("user_id", user.id).maybeSingle();
  if (profileError) throw new Error("Customer profile unavailable");
  return <AccountClient initialTab={tab === "partner" ? "partner" : tab === "information" ? "information" : "profile"} partner={<Suspense fallback={<p role="status">Загрузка / Loading / Жүктелуде…</p>}><PartnerContent userId={user.id} ordersPage={ordersPage} /></Suspense>} profile={(profile as CustomerProfile | null) ?? emptyProfile} email={user.email ?? ""} />;
}

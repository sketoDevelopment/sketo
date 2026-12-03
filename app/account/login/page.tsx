import AuthForm from "../AuthForm";
export const metadata = { title: "Вход — Sketo", robots: { index: false, follow: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ invalid?: string; next?: string }> }) {
  const params = await searchParams;
  return <AuthForm mode="login" invalid={Boolean(params.invalid)} checkout={params.next === "checkout"} />;
}

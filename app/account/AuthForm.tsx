"use client";
import Link from "next/link";
import { useActionState } from "react";
import { initialAccountState, type AccountState } from "@/lib/customer-profile";
import usePersistentLanguage from "../components/usePersistentLanguage";
import { customerLogin, customerRegister, customerForgotPassword, customerResetPassword } from "./actions";
import { accountCopy } from "./copy";
import loginStyles from "../staff/access.module.css";
import styles from "./account.module.css";
export function AccountMessage({ state }: { state: AccountState }) {
  const [language] = usePersistentLanguage();
  const copy = accountCopy[language];
  if (!state.message) return null;
  return <p className={styles.notice} role={state.status === "error" ? "alert" : "status"}>{copy[state.message as keyof typeof copy] || copy.service}</p>;
}
const actions = { login: customerLogin, register: customerRegister, forgot: customerForgotPassword, reset: customerResetPassword };
export default function AuthForm({ mode, invalid = false, checkout = false }: { mode: keyof typeof actions; invalid?: boolean; checkout?: boolean }) {
  const [language] = usePersistentLanguage();
  const t = accountCopy[language];
  const [state, action, pending] = useActionState(actions[mode], initialAccountState);
  const success = state.status === "success";
  return <main className={loginStyles.loginPage}>
    <header className={loginStyles.loginHeader}><Link href="/" className={loginStyles.loginLogo} aria-label="Sketo">sketo.</Link><div className={loginStyles.loginHeaderMeta}><span>B2B / Sketo</span><span>partner account</span></div></header>
    <section className={loginStyles.loginLayout}>
      <div className={loginStyles.loginIntro}><p className={loginStyles.loginEyebrow}>Sketo Coffee Company / B2B</p><h1 className={loginStyles.loginTitle}><span>partner</span><span>account.</span></h1></div>
      <section className={loginStyles.loginPanel} aria-labelledby="account-auth-heading">
      <div className={loginStyles.loginPanelHeader}><p className={loginStyles.loginIndex}>{mode} / 01</p><h2 id="account-auth-heading">{t[mode]}</h2></div>
    {invalid && !success && <AccountMessage state={{ status: "error", message: "invalidLink" }} />}
    {success ? <AccountMessage state={state} /> : !(mode === "reset" && invalid) && <form action={action} className={loginStyles.loginForm}>
      <input type="hidden" name="next" value={checkout ? "checkout" : ""}/>{mode !== "reset" && <label className={loginStyles.loginField}><span className={loginStyles.loginFieldHeader}>{t.email}</span><input name="email" type="email" autoComplete="username" maxLength={254} required /></label>}
      {mode !== "forgot" && <label className={loginStyles.loginField}><span className={loginStyles.loginFieldHeader}>{t.password}</span><input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 12} maxLength={256} required />{mode !== "login" && <small>{t.passwordHint}</small>}</label>}
      {(mode === "register" || mode === "reset") && <label className={loginStyles.loginField}><span className={loginStyles.loginFieldHeader}>{t.confirmation}</span><input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={256} required /></label>}
      {mode === "register" && <label className={styles.check}><input name="consent" type="checkbox" required /><Link href="/info/privacy" target="_blank" rel="noopener noreferrer">{t.consent}</Link></label>}
      <div className={styles.authFeedback}><AccountMessage state={state} /></div><button className={loginStyles.loginSubmit} disabled={pending || success}>{pending ? t.pending : mode === "forgot" ? t.send : mode === "reset" ? t.save : t[mode]}</button>
    </form>}
    <nav className={styles.authLinks}>
      {mode !== "login" && <Link href="/account/login">{t.login} ↗</Link>}
      {mode === "login" && <Link href="/account/register">{t.register} ↗</Link>}
      {mode !== "forgot" && <Link href="/account/forgot-password">{t.forgot} ↗</Link>}
      {mode === "reset" && success && <Link href="/account">{t.account} ↗</Link>}
    </nav>
  </section></section><footer className={loginStyles.loginFooter}><span>Astana / Almaty</span><span>B2B / partner account</span><span>© Sketo Coffee Company</span></footer></main>;
}

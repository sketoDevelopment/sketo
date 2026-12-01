"use client";
import LanguageSwitch from "./LanguageSwitch";
import type { Language } from "./language";
import AccountCartActions from "./AccountCartActions";
import styles from "../cart/cart.module.css";

export default function ShopHeaderActions(props: { value?: Language; onChange?: (language: Language) => void }) {
  return <div className={styles.headerActions}><LanguageSwitch {...props} /><AccountCartActions /></div>;
}

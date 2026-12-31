import { currentAdmin } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Zap, ArrowLeft } from "lucide-react";
import { LoginForm } from "./login-form";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ section?: string; expired?: string; callbackUrl?: string }> }) {
  const query = await searchParams;
  let workspace = false;
  try {
    if (query.callbackUrl) workspace = new URL(query.callbackUrl, "https://arsmotors.in").pathname === "/admin/workspace";
  } catch { /* An invalid callback uses the default admin destination. */ }
  const destination = workspace ? "/admin/workspace" : query.section === "stories" ? "/admin?section=stories" : "/admin";
  if (await currentAdmin()) redirect(destination);
  return <main className={styles.login}>
    <div className={styles.loginCard}>
      <div className={styles.loginMark}><Zap size={24} aria-hidden="true"/></div>
      <p className={styles.loginBrand}>ARS Motors Salem</p>
      <h1>Admin sign-in</h1>
      <p className={styles.muted}>Access dealership enquiries and website content.</p>
      {query.expired && <p role="status" className={styles.notice}>Your session ended. Sign in to continue.</p>}
      <LoginForm destination={destination}/>
      <Link href="/" className={styles.backLink}><ArrowLeft size={16} aria-hidden="true"/> Back to website</Link>
    </div>
  </main>;
}

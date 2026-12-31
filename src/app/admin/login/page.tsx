import { currentAdmin } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { X, ArrowLeft } from "lucide-react";
import { LoginForm } from "./login-form";
import styles from "./login.module.css";
export const dynamic = "force-dynamic";
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ section?: string; expired?: string; callbackUrl?: string }> }) {
  const query = await searchParams;
  let workspace = false;
  try {
    if (query.callbackUrl) workspace = new URL(query.callbackUrl, "https://arsmotors.in").pathname === "/admin/workspace";
  } catch { /* An invalid callback uses the default admin destination. */ }
  const destination = workspace ? "/admin/workspace" : query.section === "stories" ? "/admin?section=stories" : "/admin";
  if (await currentAdmin()) redirect(destination);
  return <main className={styles.page}>
    <section className={styles.card} aria-labelledby="login-title">
      <Link href="/" className={styles.close} aria-label="Close sign-in and return to website"><X size={19}/></Link>
      <div className={styles.visual} aria-hidden="true"><Image src="/assets/bikes/showcase-commuter.webp" alt="" width={1536} height={1024} sizes="(max-width:560px) 1px, 480px" priority className={styles.bike}/></div>
      <div className={styles.content}>
        <Image src="/assets/logo/ars-workspace.png" alt="ARS Motors" width={600} height={400} priority className={styles.logo}/>
        <h1 id="login-title">Login your Account</h1>
        <p className={styles.intro}>Sign in to manage ARS Motors Salem enquiries, vehicles, offers, and delivery stories.</p>
        {query.expired && <p role="status" className={styles.notice}>Your session ended. Sign in to continue.</p>}
        <LoginForm destination={destination}/>
        <div className={styles.footer}><Link href="/"><ArrowLeft size={13} aria-hidden="true"/>Back to ARS Motors website</Link><span>Salem Dealership</span></div>
      </div>
    </section>
  </main>;
}

"use client";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./login.module.css";
export function LoginForm({ destination }: { destination: "/admin" | "/admin?section=stories" | "/admin/workspace" }) {
  const [visible, setVisible] = useState(false);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    const redirectTo = destination;
    try {
      const result = await signIn("credentials", {
        username: String(data.get("username") || "admin"),
        password: String(data.get("password") || ""),
        redirect: false, redirectTo,
      });
      if (!result?.ok || result.error) {
        setMessage("Could not sign in. Check the username and password, or try again shortly.");
        return;
      }
      window.location.assign(redirectTo);
    } catch {
      setMessage("Sign-in is temporarily unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }
  return <form className={styles.form} onSubmit={submit}>
    <label className={styles.field}><span className={styles.srOnly}>Username or email</span><input name="username" placeholder="Username or email" autoComplete="username" autoCapitalize="none" defaultValue="admin" maxLength={254} required disabled={busy}/></label>
    <label className={styles.field}><span className={styles.srOnly}>Password</span><input name="password" placeholder="Password" type={visible ? "text" : "password"} autoComplete="current-password" maxLength={128} required disabled={busy}/><button type="button" className={styles.eye} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></label>
    {message && <p className={styles.error} role="alert">{message}</p>}
    <button className={styles.submit} disabled={busy} type="submit">{busy ? "Signing in…" : "Login"}</button>
    <button className={styles.forgot} type="button" aria-expanded={help} aria-controls="login-help" onClick={() => setHelp(value => !value)}>Forgot password?</button>
    {help && <p id="login-help" className={styles.help}>Contact the dealership administrator to reset your account password.</p>}
  </form>;
}

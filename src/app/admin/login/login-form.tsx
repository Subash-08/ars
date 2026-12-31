"use client";

import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import styles from "../admin.module.css";

export function LoginForm({ destination }: { destination: "/admin" | "/admin?section=stories" | "/admin/workspace" }) {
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

  return <form className={styles.loginForm} onSubmit={submit}>
    <label>Username or email<input name="username" autoComplete="username" autoCapitalize="none" defaultValue="admin" maxLength={254} required/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" maxLength={128} required/></label>
    {message && <p className={styles.error} role="alert">{message}</p>}
    <button className={styles.primary} disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in"}<ArrowRight size={16} aria-hidden="true"/></button>
  </form>;
}

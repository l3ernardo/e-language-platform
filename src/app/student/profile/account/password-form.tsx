"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function PasswordForm() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  return <form className="space-y-3" onSubmit={async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setPending(true); setMessage(""); setSuccess(false);
    try {
      const result = await authClient.changePassword({ currentPassword: String(data.get("currentPassword")), newPassword: String(data.get("newPassword")), revokeOtherSessions: true });
      if (result.error) setMessage(result.error.message || "Unable to change password.");
      else { setSuccess(true); setMessage("Password changed."); form.reset(); }
    } catch { setMessage("Unable to change password. Please try again."); }
    finally { setPending(false); }
  }}>
    {["currentPassword", "newPassword"].map((key, i) => <label key={key} className="block text-sm">{i ? "New password" : "Current password"}<input required name={key} type="password" autoComplete={i ? "new-password" : "current-password"} minLength={i ? 8 : undefined} className="mt-1 block w-full rounded-lg border border-brand-border bg-transparent p-3" /></label>)}
    {message && <p role="status" className={success ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>{message}</p>}
    <button disabled={pending} className="w-full rounded-lg bg-brand-deep-navy p-3 text-white disabled:opacity-60">{pending ? "Saving..." : "Change password"}</button>
  </form>;
}

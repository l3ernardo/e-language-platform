"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveProfile } from "./actions";

export function ProfileForm({ section, values }: { section: "personal" | "learning"; values: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveProfile, { success: false, message: "" });
  const fields = section === "personal"
    ? [{ key: "preferredName", label: "Preferred name", max: 100 }, { key: "phone", label: "Phone number", max: 40 }, { key: "timeZone", label: "Time zone", max: 100 }]
    : [{ key: "learningGoals", label: "My goals", max: 5000 }, { key: "learningInterests", label: "My interests", max: 1000 }, { key: "previousLearningExperience", label: "My previous learning experience", max: 5000 }];
  return <form action={action} className="space-y-4">
    <input type="hidden" name="section" value={section} />
    {fields.map(f => <label key={f.key} className="block space-y-1 text-sm font-medium">
      <span>{f.label}</span>
      {section === "learning" ? <textarea name={f.key} defaultValue={values[f.key]} maxLength={f.max} rows={5} className="block w-full rounded-lg border border-brand-border bg-transparent p-3" />
      : <input name={f.key} defaultValue={values[f.key]} maxLength={f.max} className="block w-full rounded-lg border border-brand-border bg-transparent p-3" />}
    </label>)}
    {state.message && <p role="status" className={state.success ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>{state.message}</p>}
    <button disabled={pending} className="w-full rounded-lg bg-brand-deep-navy p-3 text-white disabled:opacity-60">{pending ? "Saving..." : "Save changes"}</button>
    <Link href="/student/profile" className="block text-center text-sm text-brand-violet">Back to profile</Link>
  </form>;
}

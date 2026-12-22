"use client";

import { useActionState, useState } from "react";
import { updateStudentLearningAction, type StudentFormState } from "../actions";

export function StudentLearningEditor({ studentId, field, value, initiallyEditing = false, variant = "default" }: {
  studentId: string;
  field: "learningGoals" | "currentFocus";
  value: string | null;
  initiallyEditing?: boolean;
  variant?: "default" | "banner";
}) {
  const goals = field === "learningGoals";
  const title = goals ? "Learning goals" : "Current Focus";
  const noun = goals ? "goals" : "focus";
  const [editing, setEditing] = useState(initiallyEditing);
  const [draft, setDraft] = useState(value ?? "");
  const [saved, setSaved] = useState(value ?? "");
  const [state, action, pending] = useActionState(async (previous: StudentFormState, data: FormData) => {
    const result = await updateStudentLearningAction(previous, data);
    if (result.success) {
      setSaved(String(data.get("value") ?? "").trim());
      setEditing(false);
    }
    return result;
  }, { success: false, message: "" });

  const banner = variant === "banner";
  const sectionClass = banner
    ? "min-w-0 space-y-3 rounded-xl border border-[#eadbb9] bg-[#fbf0d8] p-5 dark:border-amber-900 dark:bg-amber-950/40"
    : "min-w-0 space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900";
  const buttonClass = banner
    ? "min-h-10 rounded-lg border border-[#e2cfaa] bg-white/60 px-3 py-1.5 text-sm font-medium text-brand-deep-navy hover:bg-white dark:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
    : "rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

  return (
    <section id={field} className={sectionClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={`text-sm font-semibold ${banner ? "text-[#79510e] dark:text-amber-200" : "text-lg text-brand-deep-navy dark:text-neutral-100"}`}>{title}</h2>
        {!editing && <button type="button" onClick={() => { setDraft(saved); setEditing(true); }} className={buttonClass}>{saved ? "Edit" : "Add"} {noun}</button>}
      </div>
      {editing ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="studentId" value={studentId} />
          <input type="hidden" name="field" value={field} />
          <label htmlFor={field + "-input"} className="block text-sm font-medium text-brand-text dark:text-neutral-200">{title}</label>
          <textarea id={field + "-input"} name="value" value={draft} onChange={event => setDraft(event.target.value)} rows={3} maxLength={5000} disabled={pending} className="w-full rounded-md border border-brand-border bg-white p-3 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100" />
          <div className="flex gap-2">
            <button disabled={pending} type="submit" className="rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50">{pending ? "Saving..." : "Save changes"}</button>
            <button disabled={pending} type="button" onClick={() => { setDraft(saved); setEditing(false); }} className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">Cancel</button>
          </div>
        </form>
      ) : <p className={`whitespace-pre-wrap break-words ${banner ? "text-base font-medium text-brand-deep-navy dark:text-neutral-100" : "text-sm text-brand-text dark:text-neutral-200"}`}>{saved || (goals ? "No learning goals recorded yet." : "No current focus recorded yet.")}</p>}
      {state.message && <p role={state.success ? "status" : "alert"} className={state.success ? "text-sm text-green-700 dark:text-green-400" : "text-sm text-red-700 dark:text-red-400"}>{state.message}</p>}
    </section>
  );
}

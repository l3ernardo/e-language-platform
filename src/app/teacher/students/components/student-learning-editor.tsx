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
    ? "min-w-0 space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40"
    : "min-w-0 space-y-4 rounded-lg border border-neutral-200 p-5 dark:border-neutral-800";
  const buttonClass = banner
    ? "rounded-md border border-amber-300 px-3 py-1.5 text-sm font-medium hover:bg-amber-100 dark:border-amber-800 dark:hover:bg-amber-900"
    : "rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700";

  return (
    <section id={field} className={sectionClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={`text-sm font-semibold ${banner ? "text-amber-950 dark:text-amber-100" : "text-lg"}`}>{title}</h2>
        {!editing && <button type="button" onClick={() => { setDraft(saved); setEditing(true); }} className={buttonClass}>{saved ? "Edit" : "Add"} {noun}</button>}
      </div>
      {editing ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="studentId" value={studentId} />
          <input type="hidden" name="field" value={field} />
          <label htmlFor={field + "-input"} className="block text-sm font-medium">{title}</label>
          <textarea id={field + "-input"} name="value" value={draft} onChange={event => setDraft(event.target.value)} rows={3} maxLength={5000} disabled={pending} className="w-full rounded-md border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950" />
          <div className="flex gap-2">
            <button disabled={pending} type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white dark:bg-white dark:text-neutral-900">{pending ? "Saving..." : "Save changes"}</button>
            <button disabled={pending} type="button" onClick={() => { setDraft(saved); setEditing(false); }} className="rounded-md border px-4 py-2 text-sm">Cancel</button>
          </div>
        </form>
      ) : <p className={`whitespace-pre-wrap break-words ${banner ? "text-base font-medium text-amber-950 dark:text-amber-100" : "text-sm"}`}>{saved || (goals ? "No learning goals recorded yet." : "No current focus recorded yet.")}</p>}
      {state.message && <p role={state.success ? "status" : "alert"} className={state.success ? "text-sm text-green-700 dark:text-green-400" : "text-sm text-red-700 dark:text-red-400"}>{state.message}</p>}
    </section>
  );
}

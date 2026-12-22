
"use client";

import { useActionState, useState } from "react";

import {
  generateStudentInvitationAction,
  type StudentInvitationState,
} from "./actions";

const initialState: StudentInvitationState = {
  success: false,
  message: "",
};

export function StudentInvitationButton({
  studentId,
}: {
  studentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    generateStudentInvitationAction,
    initialState,
  );

  const [copyMessage, setCopyMessage] = useState("");

  async function copyInvitation() {
    if (!state.url) return;

    try {
      await navigator.clipboard.writeText(state.url);
      setCopyMessage("Invitation copied.");
    } catch {
      setCopyMessage("Unable to copy. Select the link manually.");
    }
  }

  return (
    <div className="space-y-3">
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(
            "Generate an invitation link? Any previous invitation will become invalid.",
          )) {
            event.preventDefault();
            return;
          }

          setCopyMessage("");
        }}
      >
        <input
          type="hidden"
          name="studentId"
          value={studentId}
        />

        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-brand-deep-navy px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
        >
          {pending
            ? "Generating..."
            : "Generate invitation link"}
        </button>
      </form>

      {state.message && (
        <p
          role={state.success ? "status" : "alert"}
          className={`text-sm ${
            state.success
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400"
          }`}
        >
          {state.message}
        </p>
      )}

      {state.url && !pending && (
        <div className="space-y-3 rounded-xl border border-brand-border bg-brand-surface p-4 dark:border-neutral-700 dark:bg-neutral-900">
          <label
            htmlFor="student-invitation-url"
            className="block text-xs font-medium text-brand-deep-navy dark:text-neutral-100"
          >
            Activation link
          </label>

          <input
            id="student-invitation-url"
            readOnly
            value={state.url}
            className="w-full rounded-md border border-brand-border bg-white p-2 text-xs text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
          />

          <button
            type="button"
            onClick={copyInvitation}
            className="rounded-md border border-brand-border px-3 py-2 text-xs font-medium text-brand-deep-navy hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Copy invitation
          </button>

          {copyMessage && (
            <p role="status" className="text-xs">
              {copyMessage}
            </p>
          )}

          {state.expiresAt && (
            <p className="text-xs text-brand-muted dark:text-neutral-400">
              Expires:{" "}
              {new Date(
                state.expiresAt,
              ).toLocaleString()}
            </p>
          )}

          <p className="text-xs text-brand-muted dark:text-neutral-400">
            Share this link privately with the student.
            It can only be used once.
          </p>
        </div>
      )}
    </div>
  );
}

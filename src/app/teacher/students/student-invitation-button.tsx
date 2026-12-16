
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
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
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
              ? "text-green-600"
              : "text-red-600"
          }`}
        >
          {state.message}
        </p>
      )}

      {state.url && !pending && (
        <div className="space-y-3 rounded-md border border-neutral-200 p-4 dark:border-neutral-700">
          <label
            htmlFor="student-invitation-url"
            className="block text-xs font-medium"
          >
            Activation link
          </label>

          <input
            id="student-invitation-url"
            readOnly
            value={state.url}
            className="w-full rounded-md border border-neutral-300 bg-transparent p-2 text-xs dark:border-neutral-700"
          />

          <button
            type="button"
            onClick={copyInvitation}
            className="rounded-md border border-neutral-300 px-3 py-2 text-xs font-medium dark:border-neutral-700"
          >
            Copy invitation
          </button>

          {copyMessage && (
            <p role="status" className="text-xs">
              {copyMessage}
            </p>
          )}

          {state.expiresAt && (
            <p className="text-xs text-neutral-500">
              Expires:{" "}
              {new Date(
                state.expiresAt,
              ).toLocaleString()}
            </p>
          )}

          <p className="text-xs text-neutral-500">
            Share this link privately with the student.
            It can only be used once.
          </p>
        </div>
      )}
    </div>
  );
}

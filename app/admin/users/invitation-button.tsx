
"use client";

import { useActionState, useState } from "react";

import {
  generateInvitationAction,
  type InvitationState,
} from "./actions";

const initialState: InvitationState = {
  url: "",
  message: "",
};

export function InvitationButton({
  userId,
}: {
  userId: string;
}) {
  const [state, formAction, pending] = useActionState(
    generateInvitationAction,
    initialState,
  );

  const [copyMessage, setCopyMessage] = useState("");

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(state.url);
      setCopyMessage("Copied to clipboard.");
    } catch {
      setCopyMessage("Select and copy the link manually.");
    }
  }

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <input type="hidden" name="userId" value={userId} />

        <button
          type="submit"
          disabled={pending}
          onClick={() => setCopyMessage("")}
          className="whitespace-nowrap rounded-md border border-neutral-300 px-3 py-2 text-xs font-medium disabled:opacity-50 dark:border-neutral-700"
        >
          {pending
            ? "Generating..."
            : "Generate invitation"}
        </button>
      </form>

      {!pending && state.url && (
        <div className="w-64 space-y-2">
          <input
            aria-label="Invitation link"
            readOnly
            value={state.url}
            className="w-full rounded-md border border-neutral-300 bg-transparent p-2 text-xs dark:border-neutral-700"
          />

          <button
            type="button"
            onClick={copyInvitation}
            className="text-xs font-medium underline"
          >
            Copy invitation link
          </button>
        </div>
      )}

      {!pending && (
        <p role="status" className="text-xs text-neutral-500">
          {copyMessage || state.message}
        </p>
      )}
    </div>
  );
}

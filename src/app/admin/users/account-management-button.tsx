
"use client";

import { useActionState } from "react";

import {
  manageAccountAction,
  type AccountManagementState,
} from "./actions";

const initialState: AccountManagementState = {
  success: false,
  message: "",
};

export function AccountManagementButton({
  userId,
  suspended,
}: {
  userId: string;
  suspended: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    manageAccountAction,
    initialState,
  );

  const operation = suspended
    ? "REACTIVATE"
    : "SUSPEND";

  return (
    <div className="space-y-2">
      <form
        action={formAction}
        onSubmit={(event) => {
          const confirmed = window.confirm(
            suspended
              ? "Reactivate this account?"
              : "Suspend this account and revoke its sessions?",
          );

          if (!confirmed) {
            event.preventDefault();
          }
        }}
      >
        <input
          type="hidden"
          name="userId"
          value={userId}
        />

        <input
          type="hidden"
          name="operation"
          value={operation}
        />

        <button
          type="submit"
          disabled={pending}
          className={`rounded-md border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
            suspended
              ? "border-green-300 text-green-700 dark:text-green-300"
              : "border-red-300 text-red-700 dark:text-red-300"
          }`}
        >
          {pending
            ? "Updating..."
            : suspended
              ? "Reactivate"
              : "Suspend"}
        </button>
      </form>

      {state.message && (
        <p
          role="status"
          className={`text-xs ${
            state.success
              ? "text-green-600"
              : "text-red-600"
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}

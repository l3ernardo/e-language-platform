
"use client";

import { useActionState } from "react";

import {
  changeRoleAction,
  type RoleManagementState,
} from "./actions";

const initialState: RoleManagementState = {
  success: false,
  message: "",
};

export function RoleManagementButton({
  userId,
  currentRole,
}: {
  userId: string;
  currentRole: "TEACHER" | "STUDENT";
}) {
  const [state, formAction, pending] = useActionState(
    changeRoleAction,
    initialState,
  );

  const targetRole =
    currentRole === "TEACHER"
      ? "STUDENT"
      : "TEACHER";

  return (
    <div className="space-y-2">
      <form
        action={formAction}
        onSubmit={(event) => {
          const confirmed = window.confirm(
            `Change this account's role to ${targetRole}? Existing invitations will be invalidated.`,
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
          name="role"
          value={targetRole}
        />

        <button
          type="submit"
          disabled={pending}
          className="whitespace-nowrap rounded-md border border-neutral-300 px-3 py-2 text-xs font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          {pending
            ? "Updating..."
            : `Change to ${targetRole}`}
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

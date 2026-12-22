
"use client";

import { useActionState } from "react";

import {
  provisionStudentAccountAction,
  type StudentFormState,
} from "./actions";

const initialState: StudentFormState = {
  success: false,
  message: "",
};

export function ProvisionAccountButton({
  studentId,
}: {
  studentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    provisionStudentAccountAction,
    initialState,
  );

  return (
    <div className="mt-4 space-y-3">
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(
            "Create a platform account for this student?",
          )) {
            event.preventDefault();
          }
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
          className="rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
        >
          {pending
            ? "Creating account..."
            : "Create platform account"}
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
    </div>
  );
}

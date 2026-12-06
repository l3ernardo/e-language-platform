
"use client";

import { useActionState } from "react";
import {
  activateAccountAction,
  type ActivationState,
} from "./actions";

const initialState: ActivationState = {
  message: "",
};

export function ActivationForm({
  token,
}: {
  token: string;
}) {
  const [state, formAction, pending] = useActionState(
    activateAccountAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="token" value={token} />

      <div className="space-y-2">
        <label
          htmlFor="password"
          className="block text-sm font-medium"
        >
          Create password
        </label>

        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-3 dark:border-neutral-700"
        />

        <p className="text-xs text-neutral-500">
          Use at least 12 characters.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="confirmation"
          className="block text-sm font-medium"
        >
          Confirm password
        </label>

        <input
          id="confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
          className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-3 dark:border-neutral-700"
        />
      </div>

      {state.message && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-neutral-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
      >
        {pending ? "Activating..." : "Activate account"}
      </button>
    </form>
  );
}

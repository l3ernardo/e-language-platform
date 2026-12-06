
"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  createTeacherAction,
  type CreateTeacherState,
} from "../actions";

const initialState: CreateTeacherState = {
  message: "",
};

export function CreateTeacherForm() {
  const [state, formAction, isPending] = useActionState(
    createTeacherAction,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="max-w-xl space-y-6 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-2">
        <label
          htmlFor="name"
          className="block text-sm font-medium"
        >
          Full name
        </label>

        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
          disabled={isPending}
          placeholder="Enter teacher's full name"
          className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-sm focus-visible:outline-2 dark:border-neutral-700"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium"
        >
          Email address
        </label>

        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          disabled={isPending}
          placeholder="teacher@example.com"
          className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-sm focus-visible:outline-2 dark:border-neutral-700"
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">
          Account role
        </p>

        <div className="rounded-md bg-neutral-100 px-3 py-2.5 text-sm dark:bg-neutral-800">
          TEACHER
        </div>

        <p className="text-xs text-neutral-500">
          The role is assigned automatically.
        </p>
      </div>

      <div className="space-y-2 rounded-md bg-neutral-50 p-4 dark:bg-neutral-800">
        <p className="text-sm font-medium">
          Account activation
        </p>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          The account will be created without a password.
          A secure invitation will be required to activate it.
        </p>
      </div>

      {state.message && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
        <Link
          href="/admin/users"
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium dark:border-neutral-700"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
        >
          {isPending ? "Creating..." : "Create Teacher"}
        </button>
      </div>
    </form>
  );
}

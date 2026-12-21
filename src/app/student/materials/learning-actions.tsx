"use client";

import { useActionState } from "react";

import {
  completeResourceAction,
  startLearningAction,
  type LearningActionState,
} from "./assignment-actions";

const initialState: LearningActionState = {
  success: false,
  message: "",
};

export function StartLearningButton({
  assignmentId,
  started,
}: {
  assignmentId: string;
  started: boolean;
}) {
  const [state, formAction, pending] =
    useActionState(
      startLearningAction,
      initialState,
    );

  return (
    <div className="space-y-3">
      <form action={formAction}>
        <input
          name="assignmentId"
          type="hidden"
          value={assignmentId}
        />
        <button
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending
            ? "Starting..."
            : started
              ? "Continue learning"
              : "Start learning"}
        </button>
      </form>

      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-sm text-emerald-700 dark:text-emerald-300"
              : "text-sm text-red-700 dark:text-red-300"
          }
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

export function CompleteResourceButton({
  assignmentId,
  resourceId,
  completed,
}: {
  assignmentId: string;
  resourceId: string;
  completed: boolean;
}) {
  const [state, formAction, pending] =
    useActionState(
      completeResourceAction,
      initialState,
    );

  return (
    <div className="space-y-3">
      {completed ? (
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          Completed
        </p>
      ) : (
        <form action={formAction}>
          <input
            name="assignmentId"
            type="hidden"
            value={assignmentId}
          />
          <input
            name="resourceId"
            type="hidden"
            value={resourceId}
          />
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending
              ? "Saving..."
              : "Mark as completed"}
          </button>
        </form>
      )}

      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-sm text-emerald-700 dark:text-emerald-300"
              : "text-sm text-red-700 dark:text-red-300"
          }
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

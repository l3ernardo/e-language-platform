"use client";

import { useActionState, useState } from "react";

import type {
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  revokeAssignmentAction,
  updateAssignmentAction,
} from "../assignment-actions";
import { assignmentActionInitialState, type TeacherAssignmentActionState } from "../assignment-action-state";

const inputClass =
  "w-full rounded-md border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const sectionClass =
  "space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900";

function formatDate(
  value: Date | null,
) {
  return value
    ? value.toLocaleDateString(
        "en-GB",
        { timeZone: "UTC" },
      )
    : "Not started";
}

function formatDateInput(
  value: Date | null,
) {
  if (!value) {
    return "";
  }

  return value
    .toISOString()
    .slice(0, 10);
}

export function AssignmentDetails({
  studentId,
  assignment,
}: {
  studentId: string;
  assignment:
    TeacherAssignmentDto;
}) {
  const [updateState, updateAction, updating] =
    useActionState<
      TeacherAssignmentActionState,
      FormData
    >(
      updateAssignmentAction,
      assignmentActionInitialState,
    );
  const [revokeState, revokeAction, revoking] =
    useActionState<
      TeacherAssignmentActionState,
      FormData
    >(
      revokeAssignmentAction,
      assignmentActionInitialState,
    );
  const [confirmRevoke, setConfirmRevoke] =
    useState(false);

  return (
    <div className="space-y-6">
      <section className={sectionClass}>
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Assignment details
        </h2>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Capsule
            </dt>
            <dd className="font-medium text-brand-deep-navy dark:text-neutral-100">
              {assignment.capsuleTitle}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Pinned version
            </dt>
            <dd className="font-medium text-brand-deep-navy dark:text-neutral-100">
              Version{" "}
              {assignment.capsuleVersionNumber}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Assignment status
            </dt>
            <dd className="font-medium">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs ${
                  assignment.status === "ACTIVE"
                    ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                    : "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300"
                }`}
              >
                {assignment.status === "ACTIVE"
                  ? "Active"
                  : "Revoked"}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Learning progress
            </dt>
            <dd className="font-medium">
              <span
                className={
                  assignment.progress.state === "COMPLETED"
                    ? "text-green-700 dark:text-green-400"
                    : assignment.progress.state === "IN_PROGRESS"
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-brand-muted dark:text-neutral-400"
                }
              >
                {assignment.progress.state === "NOT_STARTED"
                  ? "Not started"
                  : assignment.progress.state === "IN_PROGRESS"
                    ? "In progress"
                    : "Completed"}{" "}
                ({assignment.progress.completionPercentage}%)
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Started
            </dt>
            <dd className="font-medium text-brand-deep-navy dark:text-neutral-100">
              {formatDate(
                assignment.progress.startedAt,
              )}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">
              Completed
            </dt>
            <dd className="font-medium text-brand-deep-navy dark:text-neutral-100">
              {formatDate(
                assignment.progress.completedAt,
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="assignment-resource-progress"
        className={sectionClass}
      >
        <div>
          <h2
            id="assignment-resource-progress"
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
          >
            Resource progress
          </h2>
          <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
            {assignment.progress.completedResourceCount} of{" "}
            {assignment.progress.requiredResourceCount} required resources completed.
          </p>
        </div>
        <ol className="space-y-3">
          {assignment.resourceProgress.map(
            (resource) => (
              <li
                key={resource.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-brand-border bg-brand-surface p-3 dark:border-neutral-800 dark:bg-neutral-950"
              >
                <span className="min-w-0 break-words text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                  {resource.position + 1}.{" "}
                  {resource.title}
                </span>
                <span
                  className={`text-sm ${
                    resource.completedAt
                      ? "text-green-700 dark:text-green-400"
                      : "text-brand-muted dark:text-neutral-400"
                  }`}
                >
                  {resource.completedAt
                    ? `Completed ${formatDate(resource.completedAt)}`
                    : "Not completed"}
                </span>
              </li>
            ),
          )}
        </ol>
      </section>

      {assignment.status === "ACTIVE" ? (
        <form
          action={updateAction}
          className={sectionClass}
        >
          <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Update assignment
          </h2>

          <input
            type="hidden"
            name="assignmentId"
            value={assignment.id}
          />
          <input
            type="hidden"
            name="studentId"
            value={studentId}
          />
          <input
            type="hidden"
            name="revision"
            value={assignment.revision}
          />

          <div className="space-y-2">
            <label
              htmlFor="instructions"
              className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
            >
              Instructions
            </label>
            <textarea
              id="instructions"
              name="instructions"
              rows={4}
              maxLength={5000}
              defaultValue={
                assignment.instructions ??
                ""
              }
              disabled={updating}
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="dueDate"
              className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
            >
              Due date
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              defaultValue={formatDateInput(
                assignment.dueDate,
              )}
              disabled={updating}
              className={inputClass}
            />
          </div>

          {updateState.message && (
            <p
              role={
                updateState.success
                  ? "status"
                  : "alert"
              }
              className={`rounded-xl border p-3 text-sm ${
                updateState.success
                  ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                  : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              }`}
            >
              {updateState.message}
              {updateState.code ===
                "CONFLICT" && (
                <button
                  type="button"
                  onClick={() =>
                    window.location.reload()
                  }
                  className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                >
                  Refresh assignment details
                </button>
              )}
            </p>
          )}

          <button
            type="submit"
            disabled={updating}
            className="rounded-md bg-brand-deep-navy px-5 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
          >
            {updating
              ? "Saving..."
              : "Save assignment"}
          </button>
        </form>
      ) : (
        <p className="rounded-xl border border-brand-border bg-brand-surface p-4 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
          This assignment is revoked. Its historical metadata and progress are preserved.
        </p>
      )}

      {assignment.status === "ACTIVE" && (
        <section className="space-y-4 rounded-xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900 dark:bg-red-950/30">
          <h2 className="text-lg font-semibold text-red-800 dark:text-red-200">
            Revoke assignment
          </h2>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Revocation removes future student access while preserving assignment history and progress.
          </p>

          {!confirmRevoke ? (
            <button
              type="button"
              onClick={() =>
                setConfirmRevoke(true)
              }
              className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950 dark:focus-visible:outline-red-400"
            >
              Revoke assignment
            </button>
          ) : (
            <form
              action={revokeAction}
              className="space-y-3"
            >
              <input
                type="hidden"
                name="assignmentId"
                value={assignment.id}
              />
              <input
                type="hidden"
                name="studentId"
                value={studentId}
              />
              <input
                type="hidden"
                name="revision"
                value={assignment.revision}
              />

              {revokeState.message && (
                <p
                  role={
                    revokeState.success
                      ? "status"
                      : "alert"
                  }
                  className={`rounded-xl border p-3 text-sm ${
                    revokeState.success
                      ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                      : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                  }`}
                >
                  {revokeState.message}
                  {revokeState.code ===
                    "CONFLICT" && (
                    <button
                      type="button"
                      onClick={() =>
                        window.location.reload()
                      }
                      className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                    >
                      Refresh assignment details
                    </button>
                  )}
                </p>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={revoking}
                  className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 dark:focus-visible:outline-red-400"
                >
                  {revoking
                    ? "Revoking..."
                    : "Confirm revoke"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmRevoke(
                      false,
                    )
                  }
                  disabled={revoking}
                  className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

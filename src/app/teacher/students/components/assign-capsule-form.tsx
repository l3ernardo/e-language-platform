"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import type {
  AssignableCapsuleDto,
} from "@/modules/assignments/application/dto/assignment-dto";

import {
  createAssignmentAction,
} from "../assignment-actions";
import { assignmentActionInitialState, type TeacherAssignmentActionState } from "../assignment-action-state";

const inputClass =
  "w-full rounded-md border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

export function AssignCapsuleForm({
  studentId,
  studentName,
  studentStatus,
  needsPlatformActivation,
  capsules,
}: {
  studentId: string;
  studentName: string;
  studentStatus: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  needsPlatformActivation: boolean;
  capsules: readonly AssignableCapsuleDto[];
}) {
  const [search, setSearch] =
    useState("");

  const [selectedId, setSelectedId] =
    useState("");

  const [instructions, setInstructions] =
    useState("");

  const [dueDate, setDueDate] =
    useState("");

  const [state, formAction, pending] =
    useActionState<
      TeacherAssignmentActionState,
      FormData
    >(
      createAssignmentAction,
      assignmentActionInitialState,
    );

  const eligible =
    capsules.filter(
      (capsule) => capsule.eligible,
    );

  const visible =
    eligible.filter(
      (capsule) =>
        capsule.title
          .toLowerCase()
          .includes(
            search
              .trim()
              .toLowerCase(),
          ),
    );

  const selected =
    eligible.find(
      (capsule) =>
        capsule.capsuleId ===
        selectedId,
    );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <input
        type="hidden"
        name="studentId"
        value={studentId}
      />

      {studentStatus !== "ACTIVE" && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          This student is not active. Restore active academic status before creating an assignment.
        </p>
      )}

      {needsPlatformActivation && (
        <p className="rounded-xl border border-brand-turquoise bg-brand-surface p-4 text-sm text-brand-text dark:bg-neutral-900 dark:text-neutral-200">
          No activated platform account is required to prepare this assignment. The student can access it after activating their account.
        </p>
      )}

      <div className="space-y-2">
        <label
          htmlFor="capsule-search"
          className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
        >
          Search published learning materials
        </label>

        <input
          id="capsule-search"
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(
              event.target.value,
            )
          }
          placeholder="Search by title"
          className={inputClass}
        />
      </div>

      {eligible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400">
          No eligible published learning materials are available.
        </p>
      ) : visible.length === 0 ? (
        <p
          role="status"
          className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-400"
        >
          No eligible materials match this search.
        </p>
      ) : (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
            Eligible material and exact published version
          </legend>

          {visible.map(
            (capsule) => (
              <label
                key={capsule.capsuleId}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-border bg-white p-4 transition-colors hover:bg-brand-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-violet has-[:checked]:border-brand-violet has-[:checked]:bg-brand-surface dark:border-neutral-800 dark:bg-neutral-950 dark:hover:bg-neutral-900"
              >
                <input
                  type="radio"
                  name="capsuleId"
                  value={
                    capsule.capsuleId
                  }
                  checked={
                    selectedId ===
                    capsule.capsuleId
                  }
                  onChange={() =>
                    setSelectedId(
                      capsule.capsuleId,
                    )
                  }
                  className="mt-1 accent-brand-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                  disabled={
                    pending ||
                    studentStatus !==
                      "ACTIVE"
                  }
                />

                <span>
                  <span className="block font-medium text-brand-deep-navy dark:text-neutral-100">
                    {capsule.title}
                  </span>

                  <span className="block text-xs text-brand-muted dark:text-neutral-400">
                    Version{" "}
                    {capsule.versionNumber}
                    {" · "}
                    {capsule.resourceCount}{" "}
                    {capsule.resourceCount ===
                    1
                      ? "resource"
                      : "resources"}
                  </span>
                </span>
              </label>
            ),
          )}
        </fieldset>
      )}

      {capsules.some(
        (capsule) =>
          !capsule.eligible,
      ) && (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
            Ineligible learning materials
          </h2>

          <ul className="space-y-2">
            {capsules
              .filter(
                (capsule) =>
                  !capsule.eligible,
              )
              .map(
                (capsule) => (
                  <li
                    key={
                      capsule.capsuleId
                    }
                    className="rounded-lg border border-brand-border bg-brand-surface p-3 text-sm dark:border-neutral-800 dark:bg-neutral-950"
                  >
                    <span className="font-medium text-brand-deep-navy dark:text-neutral-100">
                      {capsule.title ||
                        "Untitled material"}
                    </span>

                    <span className="ml-2 text-xs text-brand-muted dark:text-neutral-400">
                      {capsule.rejectionReason ===
                      "UNSUPPORTED_RESOURCE"
                        ? "Unsupported resources"
                        : capsule.rejectionReason ===
                            "EMPTY"
                          ? "Empty published version"
                          : capsule.rejectionReason ===
                              "ARCHIVED"
                            ? "Archived"
                            : "Not published"}
                    </span>
                  </li>
                ),
              )}
          </ul>
        </section>
      )}

      {selected && (
        <div className="space-y-4 rounded-xl border border-brand-border bg-brand-surface p-4 dark:border-neutral-800 dark:bg-neutral-950">
          <h2 className="font-medium text-brand-deep-navy dark:text-neutral-100">
            Confirmation summary
          </h2>

          <p className="text-sm text-brand-text dark:text-neutral-200">
            Assign{" "}
            <strong>
              {selected.title}
            </strong>{" "}
            version{" "}
            <strong>
              {selected.versionNumber}
            </strong>{" "}
            to{" "}
            <strong>
              {studentName}
            </strong>
            .
          </p>

          <p className="text-sm text-brand-text dark:text-neutral-200">
            <span className="font-medium">
              Instructions:
            </span>{" "}
            {instructions.trim() ||
              "No instructions"}
          </p>

          <p className="text-sm text-brand-text dark:text-neutral-200">
            <span className="font-medium">
              Due date:
            </span>{" "}
            {dueDate || "No due date"}
          </p>

          <input
            type="hidden"
            name="confirmedVersionId"
            value={
              selected.capsuleVersionId ??
              ""
            }
          />

          <input
            type="hidden"
            name="expectedCapsuleRevision"
            value={
              selected.capsuleRevision
            }
          />
        </div>
      )}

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
          disabled={pending}
          value={instructions}
          onChange={(event) =>
            setInstructions(
              event.target.value,
            )
          }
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
          disabled={pending}
          value={dueDate}
          onChange={(event) =>
            setDueDate(
              event.target.value,
            )
          }
          className={inputClass}
        />

        <p className="text-xs text-brand-muted dark:text-neutral-400">
          Optional informational calendar date.
        </p>
      </div>

      {state.message && (
        <p
          role={
            state.success
              ? "status"
              : "alert"
          }
          className={`rounded-xl border p-3 text-sm ${
            state.success
              ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {state.message}

          {state.code === "STALE_VERSION" && (
            <>
              {" "}
              Refresh the material list and choose the latest version again.

              <button
                type="button"
                onClick={() =>
                  window.location.reload()
                }
                className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                Refresh and choose again
              </button>
            </>
          )}

          {state.success && (
            <Link
              href={`/teacher/students/${encodeURIComponent(studentId)}/assignments`}
              className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
            >
              View assignment history
            </Link>
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-brand-border pt-5 dark:border-neutral-800">
        <button
          type="submit"
          disabled={
            pending ||
            state.success ||
            !selected ||
            studentStatus !==
              "ACTIVE"
          }
          className="rounded-md bg-brand-deep-navy px-5 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
        >
          {pending
            ? "Assigning..."
            : "Assign learning material"}
        </button>
      </div>
    </form>
  );
}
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
  "w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-neutral-700";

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
      className="space-y-6"
    >
      <input
        type="hidden"
        name="studentId"
        value={studentId}
      />

      {studentStatus !== "ACTIVE" && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          This student is not active. Restore active academic status before creating an assignment.
        </p>
      )}

      {needsPlatformActivation && (
        <p className="rounded-md bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-950 dark:text-blue-200">
          No activated platform account is required to prepare this assignment. The student can access it after activating their account.
        </p>
      )}

      <div className="space-y-2">
        <label
          htmlFor="capsule-search"
          className="block text-sm font-medium"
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
        <p className="rounded-md border border-dashed border-neutral-300 p-5 text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          No eligible published learning materials are available.
        </p>
      ) : visible.length === 0 ? (
        <p
          role="status"
          className="rounded-md border border-dashed border-neutral-300 p-5 text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
        >
          No eligible materials match this search.
        </p>
      ) : (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">
            Eligible material and exact published version
          </legend>

          {visible.map(
            (capsule) => (
              <label
                key={capsule.capsuleId}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-4 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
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
                  className="mt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  disabled={
                    pending ||
                    studentStatus !==
                      "ACTIVE"
                  }
                />

                <span>
                  <span className="block font-medium">
                    {capsule.title}
                  </span>

                  <span className="block text-xs text-neutral-500">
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
          <h2 className="text-sm font-medium">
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
                    className="rounded-md border border-neutral-200 p-3 text-sm dark:border-neutral-800"
                  >
                    <span className="font-medium">
                      {capsule.title ||
                        "Untitled material"}
                    </span>

                    <span className="ml-2 text-xs text-neutral-500">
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
        <div className="space-y-4 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
          <h2 className="font-medium">
            Confirmation summary
          </h2>

          <p className="text-sm">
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

          <p className="text-sm">
            <span className="font-medium">
              Instructions:
            </span>{" "}
            {instructions.trim() ||
              "No instructions"}
          </p>

          <p className="text-sm">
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
          className="block text-sm font-medium"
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
          className="block text-sm font-medium"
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

        <p className="text-xs text-neutral-500">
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
          className={`rounded-md p-3 text-sm ${
            state.success
              ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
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
                className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Refresh and choose again
              </button>
            </>
          )}

          {state.success && (
            <Link
              href={`/teacher/students/${encodeURIComponent(studentId)}/assignments`}
              className="ml-2 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              View assignment history
            </Link>
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
        <button
          type="submit"
          disabled={
            pending ||
            state.success ||
            !selected ||
            studentStatus !==
              "ACTIVE"
          }
          className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {pending
            ? "Assigning..."
            : "Assign learning material"}
        </button>
      </div>
    </form>
  );
}
"use client";

import { useActionState, useState } from "react";

import {
  STUDENT_STATUSES,
  STATUS_LABELS,
  STATUS_REASON_LABELS,
  getAllowedStatusReasons,
  supportsExpectedReturnDate,
  type AcademicStatus,
  type AcademicStatusReason,
} from "@/lib/students/student-status-domain";

import {
  changeStudentStatusAction,
  type StudentStatusFormState,
} from "./actions";

type StudentStatusFormProps = {
  studentId: string;
  currentStatus: AcademicStatus;
  currentReason: AcademicStatusReason | null;
  updatedAt: string;
};

const initialState: StudentStatusFormState = {
  success: false,
  message: "",
};

const inputClass =
  "w-full rounded-md border border-brand-border " +
  "bg-white px-3 py-2.5 text-sm text-brand-text " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet " +
  "dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const statusClasses: Record<AcademicStatus, string> = {
  ACTIVE:
    "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",

  INACTIVE:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",

  ARCHIVED:
    "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

function getDefaultReason(nextStatus: AcademicStatus): AcademicStatusReason | "" {
  return nextStatus === "ACTIVE" ? "" : getAllowedStatusReasons(nextStatus)[0];
}

export function StudentStatusForm({
  studentId,
  currentStatus,
  currentReason,
  updatedAt,
}: StudentStatusFormProps) {
  const defaultStatus: AcademicStatus =
    currentStatus === "ACTIVE"
      ? "INACTIVE"
      : "ACTIVE";

  const [isOpen, setIsOpen] = useState(false);

  const [status, setStatus] =
    useState<AcademicStatus>(defaultStatus);

  const [reason, setReason] =
    useState<AcademicStatusReason | "">(
      getDefaultReason(defaultStatus),
    );

  const [observation, setObservation] =
    useState("");

  const [expectedReturnDate, setExpectedReturnDate] =
    useState("");

  const [activationConfirmed, setActivationConfirmed] =
    useState(false);

  const [state, formAction, pending] =
    useActionState(
      changeStudentStatusAction,
      initialState,
    );

  const allowedReasons =
    getAllowedStatusReasons(status);

  const showReturnDate =
    reason !== "" && supportsExpectedReturnDate(status, reason);

  const requiresActivationConfirmation =
    status === "ACTIVE";

  const hasConflict =
    !state.success && state.code === "CONFLICT";

  const canSubmit =
    !pending &&
    !hasConflict &&
    status !== currentStatus &&
    (reason === "" ? status === "ACTIVE" : allowedReasons.includes(reason)) &&
    (
      !requiresActivationConfirmation ||
      activationConfirmed
    );

  function handleStatusChange(
    nextStatus: AcademicStatus,
  ) {
    setStatus(nextStatus);

    setReason(
      getDefaultReason(nextStatus),
    );

    setExpectedReturnDate("");
    setActivationConfirmed(false);
  }

  function handleReasonChange(
    nextReason: AcademicStatusReason | "",
  ) {
    setReason(nextReason);

    if (
      !nextReason || !supportsExpectedReturnDate(status, nextReason)
    ) {
      setExpectedReturnDate("");
    }

    setActivationConfirmed(false);
  }

  function resetForm(
    nextStatus: AcademicStatus,
  ) {
    handleStatusChange(nextStatus);
    setObservation("");
  }

  function openForm(
    nextStatus: AcademicStatus,
  ) {
    resetForm(nextStatus);
    setIsOpen(true);
  }

  function closeForm() {
    resetForm(defaultStatus);
    setIsOpen(false);
  }

  return (
    <section
      aria-labelledby="academic-status-heading"
      className="space-y-5 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2
            id="academic-status-heading"
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
          >
            Academic status
          </h2>

          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusClasses[currentStatus]}`}
          >
            {STATUS_LABELS[currentStatus]}
          </span>

          {currentReason && (
            <p className="text-sm text-brand-muted dark:text-neutral-400">
              {STATUS_REASON_LABELS[currentReason]}
            </p>
          )}
        </div>

        {!isOpen && (
          <div className="flex flex-wrap gap-2">
            {currentStatus !== "ACTIVE" && (
              <button
                type="button"
                onClick={() => openForm("ACTIVE")}
                aria-controls="academic-status-form"
                aria-expanded={false}
                className="min-h-11 rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                {currentStatus === "ARCHIVED"
                  ? "Reactivate student"
                  : "Activate student"}
              </button>
            )}

            <button
              type="button"
              onClick={() => openForm(defaultStatus)}
              aria-controls="academic-status-form"
              aria-expanded={false}
              className="min-h-11 rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Change status
            </button>

            {currentStatus !== "ARCHIVED" && (
              <button
                type="button"
                onClick={() => openForm("ARCHIVED")}
                aria-controls="academic-status-form"
                aria-expanded={false}
                className="min-h-11 rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                Archive student
              </button>
            )}
          </div>
        )}
      </div>

      {!isOpen && (
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Manage the student&apos;s academic relationship.
          All status changes are recorded in the
          academic history.
        </p>
      )}

      {isOpen && (
        <form
          id="academic-status-form"
          action={formAction}
          className="space-y-5 border-t border-brand-border pt-5 dark:border-neutral-800"
        >
          <input
            type="hidden"
            name="studentId"
            value={studentId}
          />

          <input
            type="hidden"
            name="expectedStatus"
            value={currentStatus}
          />

          <input
            type="hidden"
            name="expectedUpdatedAt"
            value={updatedAt}
          />

          <fieldset
            disabled={pending}
            className="space-y-5"
          >
            <div className="space-y-2">
              <label
                htmlFor="academic-next-status"
                className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
              >
                New academic status *
              </label>

              <select
                id="academic-next-status"
                name="status"
                value={status}
                required
                onChange={(event) =>
                  handleStatusChange(
                    event.target.value as AcademicStatus,
                  )
                }
                className={inputClass}
              >
                {STUDENT_STATUSES.map((item) => (
                  <option
                    key={item}
                    value={item}
                    disabled={item === currentStatus}
                  >
                    {STATUS_LABELS[item]}
                    {item === currentStatus
                      ? " (current)"
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="academic-status-reason"
                className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
              >
                {status === "ACTIVE" ? "Reason (optional)" : "Reason *"}
              </label>

              <select
                id="academic-status-reason"
                name="reason"
                value={reason}
                required={status !== "ACTIVE"}
                onChange={(event) =>
                  handleReasonChange(
                    event.target.value as AcademicStatusReason | "",
                  )
                }
                className={inputClass}
              >
                {status === "ACTIVE" && <option value="">No reason selected</option>}
                {allowedReasons.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {STATUS_REASON_LABELS[item]}
                  </option>
                ))}
              </select>
            </div>

            {showReturnDate && (
              <div className="space-y-2">
                <label
                  htmlFor="academic-return-date"
                  className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
                >
                  Expected return date (optional)
                </label>

                <input
                  id="academic-return-date"
                  name="expectedReturnDate"
                  type="date"
                  value={expectedReturnDate}
                  onChange={(event) =>
                    setExpectedReturnDate(
                      event.target.value,
                    )
                  }
                  aria-describedby="academic-return-date-help"
                  className={inputClass}
                />

                <p
                  id="academic-return-date-help"
                  className="text-xs text-brand-muted dark:text-neutral-400"
                >
                  This date is for academic planning
                  only. It does not automatically
                  reactivate the student.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="academic-status-observation"
                className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
              >
                Observation (optional)
              </label>

              <textarea
                id="academic-status-observation"
                name="observation"
                value={observation}
                maxLength={2000}
                rows={4}
                onChange={(event) =>
                  setObservation(event.target.value)
                }
                placeholder="Add relevant academic context..."
                aria-describedby="academic-observation-help"
                className={inputClass}
              />

              <p
                id="academic-observation-help"
                className="text-xs text-brand-muted dark:text-neutral-400"
              >
                {observation.length}/2000 characters.
                This observation will be included in
                the academic status history.
              </p>
            </div>

            {requiresActivationConfirmation && (
              <div className="space-y-3 rounded-xl border border-brand-border bg-brand-surface p-4 dark:border-neutral-700 dark:bg-neutral-900">
                <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                  Activation requirements
                </p>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    name="activationConfirmed"
                    value="on"
                    checked={activationConfirmed}
                    required
                    onChange={(event) =>
                      setActivationConfirmed(
                        event.target.checked,
                      )
                    }
                    className="mt-1 h-4 w-4 shrink-0"
                  />

                  <span className="text-sm">
                    I confirm that the student&apos;s
                    registration is complete, payment
                    has been confirmed and the academic
                    relationship is active.
                  </span>
                </label>

                <p className="text-xs text-brand-muted dark:text-neutral-400">
                  This confirmation is recorded by the
                  teacher. No automatic payment
                  verification is performed. A portal account or accepted invitation is not required.
                </p>
              </div>
            )}
          </fieldset>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
            <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
              {STATUS_LABELS[currentStatus]}
              {" → "}
              {STATUS_LABELS[status]}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
              This change will be recorded in the
              student&apos;s academic history.
              Existing academic records will be
              preserved.
            </p>

            {status !== "ACTIVE" && (
              <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                Student portal access will be blocked, including new operations from existing sessions.
                Existing classes and assignments are
                not automatically cancelled.
              </p>
            )}

            {status === "ACTIVE" && (
              <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                Activation does not automatically
                create a portal account or send an invitation. An existing eligible account can regain access.
              </p>
            )}
          </div>

          {state.message && (
            <p
              role={state.success ? "status" : "alert"}
              className={`rounded-md p-3 text-sm ${
                state.success
                  ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
                  : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
              }`}
            >
              {state.message}
            </p>
          )}

          {hasConflict && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Refresh student profile
            </button>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-brand-border pt-5 dark:border-neutral-800">
            <button
              type="submit"
              disabled={!canSubmit}
              className="min-h-11 rounded-md bg-brand-deep-navy px-5 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50"
            >
              {pending
                ? "Updating..."
                : "Confirm status change"}
            </button>

            <button
              type="button"
              disabled={pending}
              onClick={closeForm}
              className="min-h-11 rounded-md border border-brand-border px-5 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

"use client";

import { useActionState, useState } from "react";
import { Input, Select, Textarea, StatusBadge } from "@/app/components/ui/controls";
import { Button } from "@/app/components/ui/primitives";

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


const statusTones = { ACTIVE: "success", INACTIVE: "warning", ARCHIVED: "neutral" } as const;

function getDefaultReason(
  currentStatus: AcademicStatus,
  nextStatus: AcademicStatus,
): AcademicStatusReason {
  if (nextStatus === "ACTIVE") {
    return currentStatus === "ARCHIVED"
      ? "REACTIVATED"
      : "PAYMENT_CONFIRMED";
  }

  return getAllowedStatusReasons(nextStatus)[0];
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
    useState<AcademicStatusReason>(
      getDefaultReason(currentStatus, defaultStatus),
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
    supportsExpectedReturnDate(status, reason);

  const requiresActivationConfirmation =
    status === "ACTIVE";

  const hasConflict =
    !state.success && state.code === "CONFLICT";

  const canSubmit =
    !pending &&
    !hasConflict &&
    status !== currentStatus &&
    allowedReasons.includes(reason) &&
    (
      !requiresActivationConfirmation ||
      activationConfirmed
    );

  function handleStatusChange(
    nextStatus: AcademicStatus,
  ) {
    setStatus(nextStatus);

    setReason(
      getDefaultReason(currentStatus, nextStatus),
    );

    setExpectedReturnDate("");
    setActivationConfirmed(false);
  }

  function handleReasonChange(
    nextReason: AcademicStatusReason,
  ) {
    setReason(nextReason);

    if (
      !supportsExpectedReturnDate(
        status,
        nextReason,
      )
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
      className="space-y-5 rounded-xl border border-workspace-border bg-workspace-surface p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h2
            id="academic-status-heading"
            className="text-lg font-semibold"
          >
            Academic status
          </h2>

          <StatusBadge tone={statusTones[currentStatus]}>
            {STATUS_LABELS[currentStatus]}
          </StatusBadge>

          {currentReason && (
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {STATUS_REASON_LABELS[currentReason]}
            </p>
          )}
        </div>

        {!isOpen && (
          <div className="flex flex-wrap gap-2">
            {currentStatus !== "ACTIVE" && (
              <Button
                type="button"
                onClick={() => openForm("ACTIVE")}
                aria-controls="academic-status-form"
                aria-expanded={false}
                variant="primary"
              >
                {currentStatus === "ARCHIVED"
                  ? "Reactivate student"
                  : "Activate student"}
              </Button>
            )}

            <Button
              type="button"
              onClick={() => openForm(defaultStatus)}
              aria-controls="academic-status-form"
              aria-expanded={false}
              variant="outline"
            >
              Change status
            </Button>

            {currentStatus !== "ARCHIVED" && (
              <Button
                type="button"
                onClick={() => openForm("ARCHIVED")}
                aria-controls="academic-status-form"
                aria-expanded={false}
                variant="outline"
              >
                Archive student
              </Button>
            )}
          </div>
        )}
      </div>

      {!isOpen && (
        <p className="text-sm text-neutral-500">
          Manage the student&apos;s academic relationship.
          All status changes are recorded in the
          academic history.
        </p>
      )}

      {isOpen && (
        <form
          id="academic-status-form"
          action={formAction}
          className="space-y-5 border-t border-neutral-200 pt-5 dark:border-neutral-800"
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
                className="block text-sm font-medium"
              >
                New academic status *
              </label>

              <Select
                id="academic-next-status"
                name="status"
                value={status}
                required
                onChange={(event) =>
                  handleStatusChange(
                    event.target.value as AcademicStatus,
                  )
                }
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
              </Select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="academic-status-reason"
                className="block text-sm font-medium"
              >
                Reason *
              </label>

              <Select
                id="academic-status-reason"
                name="reason"
                value={reason}
                required
                onChange={(event) =>
                  handleReasonChange(
                    event.target.value as AcademicStatusReason,
                  )
                }
              >
                {allowedReasons.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {STATUS_REASON_LABELS[item]}
                  </option>
                ))}
              </Select>
            </div>

            {showReturnDate && (
              <div className="space-y-2">
                <label
                  htmlFor="academic-return-date"
                  className="block text-sm font-medium"
                >
                  Expected return date (optional)
                </label>

                <Input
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
                />

                <p
                  id="academic-return-date-help"
                  className="text-xs text-neutral-500"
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
                className="block text-sm font-medium"
              >
                Observation (optional)
              </label>

              <Textarea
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
              />

              <p
                id="academic-observation-help"
                className="text-xs text-neutral-500"
              >
                {observation.length}/2000 characters.
                This observation will be included in
                the academic status history.
              </p>
            </div>

            {requiresActivationConfirmation && (
              <div className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
                <p className="text-sm font-medium">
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
                    className="mt-1 h-4 w-4 shrink-0 accent-brand-accent"
                  />

                  <span className="text-sm">
                    I confirm that the student&apos;s
                    registration is complete, payment
                    has been confirmed and the academic
                    relationship is active.
                  </span>
                </label>

                <p className="text-xs text-neutral-500">
                  This confirmation is recorded by the
                  teacher. No automatic payment
                  verification is performed.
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
                Student access and eligibility for
                academic activities may be restricted.
                Existing classes and assignments are
                not automatically cancelled.
              </p>
            )}

            {status === "ACTIVE" && (
              <p className="mt-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                Activation does not automatically
                create a platform account or send
                an invitation.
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
            <Button
              type="button"
              onClick={() => window.location.reload()}
              variant="outline"
            >
              Refresh student profile
            </Button>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <Button
              type="submit"
              disabled={!canSubmit}
              variant="primary"
            >
              {pending
                ? "Updating..."
                : "Confirm status change"}
            </Button>

            <Button
              type="button"
              disabled={pending}
              onClick={closeForm}
              variant="outline"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

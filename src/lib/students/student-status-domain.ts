export const STUDENT_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
] as const;

export type AcademicStatus =
  (typeof STUDENT_STATUSES)[number];

export const ACTIVE_REASONS = [
  "REGISTRATION_COMPLETED",
  "PAYMENT_CONFIRMED",
  "REACTIVATED",
] as const;

export const INACTIVE_REASONS = [
  "REGISTRATION_INCOMPLETE",
  "PAYMENT_AWAITING_CONFIRMATION",
  "OVERDUE_PAYMENT",
] as const;

export const ARCHIVED_REASONS = [
  "HOLIDAYS",
  "SICK_LEAVE",
  "TEMPORARY_PAUSE",
  "COURSE_COMPLETED",
  "WITHDRAWN",
  "OTHER",
] as const;

export const STUDENT_STATUS_REASONS = [
  ...ACTIVE_REASONS,
  ...INACTIVE_REASONS,
  ...ARCHIVED_REASONS,
] as const;

export type AcademicStatusReason =
  (typeof STUDENT_STATUS_REASONS)[number];

export const INITIAL_STUDENT_STATUS = {
  status: "INACTIVE",
  reason: "PAYMENT_AWAITING_CONFIRMATION",
} as const;

export const STATUS_LABELS: Record<
  AcademicStatus,
  string
> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

export const STATUS_REASON_LABELS: Record<
  AcademicStatusReason,
  string
> = {
  REGISTRATION_COMPLETED:
    "Registration completed",

  PAYMENT_CONFIRMED:
    "Payment confirmed",

  REACTIVATED:
    "Reactivated",

  REGISTRATION_INCOMPLETE:
    "Registration incomplete",

  PAYMENT_AWAITING_CONFIRMATION:
    "Payment awaiting confirmation",

  OVERDUE_PAYMENT:
    "Overdue payment",

  HOLIDAYS:
    "Holidays",

  SICK_LEAVE:
    "Sick leave",

  TEMPORARY_PAUSE:
    "Temporary pause",

  COURSE_COMPLETED:
    "Course completed",

  WITHDRAWN:
    "Withdrawn",

  OTHER:
    "Other",
};

export function getAllowedStatusReasons(
  status: AcademicStatus,
): readonly AcademicStatusReason[] {
  switch (status) {
    case "ACTIVE":
      return ACTIVE_REASONS;

    case "INACTIVE":
      return INACTIVE_REASONS;

    case "ARCHIVED":
      return ARCHIVED_REASONS;
  }
}

export function isStatusReasonAllowed(
  status: AcademicStatus,
  reason: AcademicStatusReason,
): boolean {
  return getAllowedStatusReasons(status)
    .includes(reason);
}

export function supportsExpectedReturnDate(
  status: AcademicStatus,
  reason: AcademicStatusReason,
): boolean {
  return (
    status === "ARCHIVED" &&
    (
      reason === "HOLIDAYS" ||
      reason === "SICK_LEAVE" ||
      reason === "TEMPORARY_PAUSE"
    )
  );
}

export function canTransitionStatus(
  currentStatus: AcademicStatus,
  nextStatus: AcademicStatus,
): boolean {
  return currentStatus !== nextStatus;
}
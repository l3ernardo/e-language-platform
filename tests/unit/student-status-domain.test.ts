import {
  describe,
  expect,
  it,
} from "vitest";

import {
  STUDENT_STATUSES,
  STUDENT_STATUS_REASONS,
  INITIAL_STUDENT_STATUS,
  STATUS_LABELS,
  STATUS_REASON_LABELS,
  getAllowedStatusReasons,
  isStatusReasonAllowed,
  supportsExpectedReturnDate,
  canTransitionStatus,
} from "@/lib/students/student-status-domain";

describe("Student academic status domain", () => {
  it("defines exactly three academic statuses", () => {
    expect(STUDENT_STATUSES).toEqual([
      "ACTIVE",
      "INACTIVE",
      "ARCHIVED",
    ]);
  });

  it("defaults new registrations to inactive", () => {
    expect(INITIAL_STUDENT_STATUS).toEqual({
      status: "INACTIVE",
      reason:
        "PAYMENT_AWAITING_CONFIRMATION",
    });
  });

  it("defines twelve unique status reasons", () => {
    expect(
      new Set(STUDENT_STATUS_REASONS).size,
    ).toBe(12);
  });

  it("defines the expected inactive reasons", () => {
    expect(
      getAllowedStatusReasons("INACTIVE"),
    ).toEqual([
      "REGISTRATION_INCOMPLETE",
      "PAYMENT_AWAITING_CONFIRMATION",
      "OVERDUE_PAYMENT",
    ]);
  });

  it("defines six archive reasons", () => {
    expect(
      getAllowedStatusReasons("ARCHIVED"),
    ).toHaveLength(6);
  });

  it.each(STUDENT_STATUSES)(
    "provides a display label for %s",
    (status) => {
      expect(
        STATUS_LABELS[status],
      ).toBeTruthy();
    },
  );

  it.each(STUDENT_STATUS_REASONS)(
    "provides a reason label for %s",
    (reason) => {
      expect(
        STATUS_REASON_LABELS[reason],
      ).toBeTruthy();
    },
  );

  it("rejects archive reasons for active students", () => {
    expect(
      isStatusReasonAllowed(
        "ACTIVE",
        "HOLIDAYS",
      ),
    ).toBe(false);
  });

  it("rejects payment reasons for archived students", () => {
    expect(
      isStatusReasonAllowed(
        "ARCHIVED",
        "OVERDUE_PAYMENT",
      ),
    ).toBe(false);
  });

  it("allows valid inactive reasons", () => {
    expect(
      isStatusReasonAllowed(
        "INACTIVE",
        "OVERDUE_PAYMENT",
      ),
    ).toBe(true);
  });

  it.each([
    "HOLIDAYS",
    "SICK_LEAVE",
    "TEMPORARY_PAUSE",
  ] as const)(
    "supports expected return date for %s",
    (reason) => {
      expect(
        supportsExpectedReturnDate(
          "ARCHIVED",
          reason,
        ),
      ).toBe(true);
    },
  );

  it.each([
    "COURSE_COMPLETED",
    "WITHDRAWN",
    "OTHER",
  ] as const)(
    "rejects expected return date for %s",
    (reason) => {
      expect(
        supportsExpectedReturnDate(
          "ARCHIVED",
          reason,
        ),
      ).toBe(false);
    },
  );

  it("does not support return dates for active students", () => {
    expect(
      supportsExpectedReturnDate(
        "ACTIVE",
        "PAYMENT_CONFIRMED",
      ),
    ).toBe(false);
  });

  it("allows transitions between different statuses", () => {
    for (const current of STUDENT_STATUSES) {
      for (const next of STUDENT_STATUSES) {
        expect(
          canTransitionStatus(current, next),
        ).toBe(current !== next);
      }
    }
  });
});
import { describe, expect, it } from "vitest";
import { getAbsenceReviewStatus, getAttendanceLabel, isAbsenceReviewEligible } from "@/lib/booking/absence-review-policy";
import { absenceReviewInputSchema } from "@/lib/validations/absence-review.schema";

const endsAt = new Date("2027-02-11T23:00:00Z");
const booking = {
  absenceNotifiedAt: "2027-02-11T18:00:00Z",
  status: "CONFIRMED" as const,
  lesson: { kind: "INDIVIDUAL" as const, status: "PUBLISHED" as const, endsAt },
};
const input = {
  bookingId: "550e8400-e29b-41d4-a716-446655440001",
  expectedVersion: 0,
  attendanceStatus: "EXCUSED_ABSENCE",
  classAccountingStatus: "NOT_USED",
};

describe("absence review policies", () => {
  it("distinguishes no report, pending review and completed review without deriving accounting from attendance", () => {
    expect(getAbsenceReviewStatus({ ...booking, absenceNotifiedAt: null, absenceReviewVersion: 0 })).toBe("NOT_REPORTED");
    expect(getAbsenceReviewStatus({ ...booking, absenceReviewVersion: 0 })).toBe("UNDER_REVIEW");
    expect(getAbsenceReviewStatus({ ...booking, absenceReviewVersion: 1 })).toBe("REVIEW_COMPLETED");
  });

  it.each([
    { ...booking, status: "CANCELLED" as const },
    { ...booking, lesson: { ...booking.lesson, status: "CANCELLED" as const } },
    { ...booking, lesson: { ...booking.lesson, kind: "GROUP" as const } },
    { ...booking, assignedToLessonTeacher: false },
  ])("preserves the report without promising an ineligible review: %j", unavailable => {
    expect(getAbsenceReviewStatus({ ...unavailable, absenceReviewVersion: 0 })).toBe("REVIEW_UNAVAILABLE");
    expect(getAbsenceReviewStatus({ ...unavailable, absenceReviewVersion: 1 })).toBe("REVIEW_COMPLETED");
  });

  it("requires the scheduled class to have ended, with an inclusive end boundary", () => {
    expect(isAbsenceReviewEligible(booking, new Date(endsAt.getTime() - 1))).toBe(false);
    expect(isAbsenceReviewEligible(booking, endsAt)).toBe(true);
    expect(isAbsenceReviewEligible({ ...booking, lesson: { ...booking.lesson, status: "COMPLETED" } }, endsAt)).toBe(true);
  });

  it("excludes cancelled, unreported, unconfirmed and group lessons", () => {
    expect(isAbsenceReviewEligible({ ...booking, absenceNotifiedAt: null }, endsAt)).toBe(false);
    expect(isAbsenceReviewEligible({ ...booking, status: "REQUESTED" }, endsAt)).toBe(false);
    expect(isAbsenceReviewEligible({ ...booking, lesson: { ...booking.lesson, status: "CANCELLED" } }, endsAt)).toBe(false);
    expect(isAbsenceReviewEligible({ ...booking, lesson: { ...booking.lesson, kind: "GROUP" } }, endsAt)).toBe(false);
  });

  it.each([
    ["EXCUSED_ABSENCE", "NOT_USED"], ["EXCUSED_ABSENCE", "USED"],
    ["MISSED", "NOT_USED"], ["MISSED", "USED"],
  ])("allows independent outcomes: %s / %s", (attendanceStatus, classAccountingStatus) => {
    expect(absenceReviewInputSchema.safeParse({ ...input, attendanceStatus, classAccountingStatus }).success).toBe(true);
  });

  it("rejects incomplete outcomes, invalid versions, reviewer impersonation and excessive messages", () => {
    for (const overrides of [
      { attendanceStatus: "ATTENDED" }, { attendanceStatus: "NOT_RECORDED" },
      { classAccountingStatus: "NOT_DECIDED" }, { classAccountingStatus: undefined },
      { expectedVersion: -1 }, { expectedVersion: 0.5 },
      { reviewedById: "another-teacher" }, { studentMessage: "a".repeat(1001) },
    ]) expect(absenceReviewInputSchema.safeParse({ ...input, ...overrides }).success).toBe(false);
  });

  it("normalizes optional messages and preserves the original attendance values", () => {
    expect(absenceReviewInputSchema.parse({ ...input, studentMessage: "  Reviewed. " }).studentMessage).toBe("Reviewed.");
    expect(absenceReviewInputSchema.parse(input).studentMessage).toBeNull();
    expect(getAttendanceLabel("MISSED")).toBe("Absent");
    expect(getAttendanceLabel("EXCUSED_ABSENCE")).toBe("Excused absence");
  });
});

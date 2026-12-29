import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { canOpenBookingManagement, formatCancellationDeadline } from "@/app/student/lessons/[lessonId]/booking-management-ui";
import { AbsenceAcknowledgement, AbsenceReviewLink, AbsenceReviewUnavailable } from "@/app/student/lessons/[lessonId]/absence-acknowledgement";
import { NotifyAbsenceForm } from "@/app/student/lessons/[lessonId]/booking-management-controls";
import type { StudentLessonDetails } from "@/lib/booking/student-lesson-queries";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => createElement("a", { ...props, href }, children),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/student/lessons/lesson-actions", () => ({
  cancelStudentLessonBooking: vi.fn(),
  notifyStudentLessonAbsence: vi.fn(),
}));

const booking: NonNullable<StudentLessonDetails["booking"]> = {
  id: "test-booking",
  status: "CONFIRMED",
  requestedAt: null,
  confirmedAt: null,
  declinedAt: null,
  cancelledAt: null,
  expiredAt: null,
  absenceNotifiedAt: null,
  absenceReviewStatus: "NOT_REPORTED",
  absenceReviewOutcome: null,
  cancelledByStudent: false,
  assessment: null,
};

describe("student booking management presentation", () => {
  it("acknowledges a saved absence without claiming an external notification or accounting decision", () => {
    const html = renderToStaticMarkup(createElement(AbsenceAcknowledgement));
    expect(html).toContain("Absence notified");
    expect(html).toContain("Thank you for letting us know.");
    expect(html).toContain("Under review");
    expect(html).toContain("Back to My Classes");
    expect(html).toContain('href="/student/lessons"');
    expect(html).not.toContain("Notify my teacher");
    expect(html).not.toContain("Not used");
  });
  it("links only reported absences to their persistent acknowledgement", () => {
    for (const status of ["UNDER_REVIEW", "REVIEW_COMPLETED"] as const) {
      const html = renderToStaticMarkup(createElement(AbsenceReviewLink, { lessonId: "test-lesson", status }));
      expect(html).toContain('href="/student/lessons/test-lesson/manage/absence"');
      expect(html).toContain(status === "UNDER_REVIEW" ? "Under review" : "Review completed");
    }
    expect(renderToStaticMarkup(createElement(AbsenceReviewLink, { lessonId: "test-lesson", status: "NOT_REPORTED" }))).toBe("");
  });
  it("preserves a report that is no longer eligible without claiming an outcome", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewUnavailable));
    expect(html).toContain("Review unavailable");
    expect(html).toContain("Your absence report is recorded");
    expect(html).not.toContain("Under review");
    expect(html).not.toContain("Review completed");
    expect(html).not.toContain("Book another class");
    const link = renderToStaticMarkup(createElement(AbsenceReviewLink, { lessonId: "test-lesson", status: "REVIEW_UNAVAILABLE" }));
    expect(link).toContain("Review unavailable");
    expect(link).toContain('href="/student/lessons/test-lesson/manage/absence"');
  });
  it("keeps management reachable inside the late absence window", () => {
    expect(canOpenBookingManagement({ booking, canCancelBooking: false, canNotifyAbsence: true })).toBe(true);
  });
  it("keeps an existing absence report and timely student cancellation receipt accessible", () => {
    expect(canOpenBookingManagement({ booking: { ...booking, absenceNotifiedAt: "2027-02-08T12:00:00Z", absenceReviewStatus: "UNDER_REVIEW" }, canCancelBooking: false, canNotifyAbsence: false })).toBe(true);
    expect(canOpenBookingManagement({ booking: { ...booking, status: "CANCELLED", cancelledByStudent: true }, canCancelBooking: false, canNotifyAbsence: false })).toBe(true);
    expect(canOpenBookingManagement({ booking: { ...booking, status: "CANCELLED" }, canCancelBooking: false, canNotifyAbsence: false })).toBe(false);
  });
  it("does not expose management without an authorized booking", () => {
    expect(canOpenBookingManagement({ booking: null, canCancelBooking: false, canNotifyAbsence: false })).toBe(false);
  });
  it("displays the precise 24-hour deadline in the student's local timezone", () => {
    const deadline = formatCancellationDeadline({ startsAt: "2027-02-09T22:00:00Z", timeZone: "UTC" }, "America/Sao_Paulo");
    expect(deadline).toContain("February 8, 2027");
    expect(deadline).toContain("7:00 PM");
    expect(deadline).toContain("local time");
  });
  it("subtracts 24 elapsed hours across a daylight saving change", () => {
    const deadline = formatCancellationDeadline({ startsAt: "2027-03-14T14:00:00Z", timeZone: "UTC" }, "America/New_York");
    expect(deadline).toContain("March 13, 2027");
    expect(deadline).toContain("9:00 AM");
  });
  it("renders required reasons, optional details, and no active submit before selection", () => {
    const html = renderToStaticMarkup(createElement(NotifyAbsenceForm, { bookingId: "test-booking", backHref: "/student/lessons/test/manage" }));
    for (const reason of ["Health reasons", "Personal or family circumstances", "Work or study commitments", "Technical difficulties", "Other"]) {
      expect(html).toContain(reason);
    }
    expect(html).toContain('name="reason"');
    expect(html).toContain("Additional information (optional)");
    expect(html).toContain('maxLength="1000"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("Notify my teacher");
  });
});

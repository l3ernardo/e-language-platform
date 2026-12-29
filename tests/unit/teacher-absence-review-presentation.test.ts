import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AbsenceReviewPanel } from "@/app/teacher/calendar/lessons/[lessonId]/absence-review-panel";
import type { TeacherLessonDetails } from "@/lib/booking/lesson-queries";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/teacher/calendar/lesson-actions", () => ({ submitTeacherAbsenceReview: vi.fn() }));

type Booking = TeacherLessonDetails["bookings"][number];
const lesson = { kind: "INDIVIDUAL", status: "PUBLISHED", endsAt: "2027-02-09T20:00:00Z", timeZone: "UTC" } as const;
const now = new Date(lesson.endsAt);
const booking: Booking = {
  id: "booking-test", studentId: "student-test", student: { id: "student-test", name: "Test Student", email: null },
  status: "CONFIRMED", attendanceStatus: "NOT_RECORDED", classAccountingStatus: "NOT_DECIDED", absenceReviewVersion: 0,
  requestedAt: null, confirmedAt: null, declinedAt: null, declineReason: null, cancelledAt: null,
  absenceNotifiedAt: "2027-02-09T13:00:00Z", absenceReason: "HEALTH", absenceDetails: "Not feeling well", absenceReviews: [],
};
const previous: Booking["absenceReviews"][number] = {
  revision: 1, reviewedAt: "2027-02-09T20:05:00Z", attendanceStatus: "MISSED", classAccountingStatus: "USED",
  studentMessage: "Original decision", reviewedBy: { name: "Teacher" },
};
const latest: Booking["absenceReviews"][number] = {
  ...previous, revision: 2, reviewedAt: "2027-02-10T08:00:00Z", attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Corrected decision",
};
const completed: Booking = { ...booking, absenceReviewVersion: 2, attendanceStatus: latest.attendanceStatus, classAccountingStatus: latest.classAccountingStatus, absenceReviews: [latest, previous] };

describe("teacher absence review presentation", () => {
  it("shows both required independent decisions without default selection at the scheduled end", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking, lesson, now }));
    for (const label of ["Under review", "Health reasons", "Not feeling well", "Attendance", "Absent", "Excused absence", "Class accounting", "Used", "Not used", "Complete review", "Message to student (optional)"]) expect(html).toContain(label);
    expect(html).not.toContain('checked=""');
    expect(html).toContain('disabled=""');
    expect(html).toContain('maxLength="1000"');
  });
  it("prevents review even one millisecond before the class ends", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking, lesson, now: new Date(now.getTime() - 1) }));
    expect(html).toContain("Final review opens after the scheduled class ends");
    expect(html).not.toContain("Complete review");
    expect(html).not.toContain("<form");
  });
  it.each(["CANCELLED", "DRAFT"] as const)("does not expose a review form for %s lessons", status => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking, lesson: { ...lesson, status }, now }));
    expect(html).toContain("no longer eligible");
    expect(html).toContain("Review unavailable");
    expect(html).not.toContain("Under review");
    expect(html).not.toContain("<form");
  });
  it("excludes bookings without an absence report", () => {
    expect(renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking: { ...booking, absenceNotifiedAt: null }, lesson, now }))).toBe("");
  });
  it("shows completed outcome, preserves earlier decisions, and pre-fills the correction", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking: completed, lesson, now }));
    for (const label of ["Review completed", "Excused absence", "Not used", "Review history (2)", "Revision 2", "Revision 1", "Original decision", "Corrected decision", "Correct review", "Save correction"]) expect(html).toContain(label);
    expect(html).not.toContain("Under review");
    expect(html.match(/checked=""/g)).toHaveLength(2);
    expect(html).toContain('disabled=""'); // unchanged corrections cannot be submitted
  });
  it("does not edit a completed review with a missing or inconsistent snapshot", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking: { ...completed, absenceReviews: [previous] }, lesson, now }));
    expect(html).toContain("review history is inconsistent");
    expect(html).not.toContain("Save correction");
  });
  it("does not correct a previously reviewed booking if the lesson was cancelled", () => {
    const html = renderToStaticMarkup(createElement(AbsenceReviewPanel, { booking: completed, lesson: { ...lesson, status: "CANCELLED" }, now }));
    expect(html).toContain("Review completed");
    expect(html).toContain("Review history (2)");
    expect(html).not.toContain("Save correction");
  });
});

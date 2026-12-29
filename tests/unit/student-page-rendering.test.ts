import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MaterialList } from "@/app/student/materials/material-list";
import { MyClassesDashboard } from "@/app/student/lessons/my-classes-dashboard";
import { AvailableLessons, BookingList } from "@/app/student/lessons/lesson-list";
import type { AvailableStudentLesson, StudentLessonBooking } from "@/lib/booking/student-lesson-queries";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => createElement("a", { ...props, href }, children),
}));
vi.mock("@/app/student/lessons/booking-controls", () => ({
  RequestBookingButton: ({ lessonId }: { lessonId: string }) => createElement("button", { "data-lesson": lessonId }, "Request booking"),
}));

vi.mock("@/app/student/lessons/[lessonId]/meeting-access", () => ({ StudentMeetingAccess: () => null }));

const assignment = {
  id: "assignment-a",
  capsuleTitle: "Greetings in Context",
  capsuleDescription: "Explore greetings",
  learningCycleStages: ["EXPLORE" as const],
  resourceCount: 4,
  status: "ACTIVE" as const,
  instructions: "Listen carefully",
  dueDate: null,
  progress: { state: "IN_PROGRESS" as const, completionPercentage: 75 },
};

const lesson: StudentLessonBooking["lesson"] = {
  id: "lesson-a",
  title: "Daily Moves",
  status: "PUBLISHED",
  kind: "INDIVIDUAL",
  startsAt: "2027-02-25T22:00:00Z",
  endsAt: "2027-02-25T23:00:00Z",
  timeZone: "UTC",
};

describe("student page presentation", () => {
  it("shows real progress and correct assignment actions while excluding revoked access", () => {
    const html = renderToStaticMarkup(createElement(MaterialList, { assignments: [
      assignment,
      { ...assignment, id: "revoked-id", capsuleTitle: "Revoked resource", status: "REVOKED" },
      { ...assignment, id: "completed-id", capsuleTitle: "Completed resource", progress: { state: "COMPLETED", completionPercentage: 100 } },
    ], currentFocus: null, feedback: [] }));
    expect(html).toContain("Greetings in Context");
    expect(html).toContain('aria-valuenow="75"');
    expect(html).toContain("Continue learning");
    expect(html).toContain('href="/student/materials/assignment-a"');
    expect(html).toContain("Revoked resource");
    expect(html).not.toContain('href="/student/materials/revoked-id"');
    expect(html).toContain('href="/student/materials/completed-id"');
    expect(html).toContain("Review");
    expect(html).toContain("Listen carefully");
  });

  it("displays a meaningful empty learning state", () => {
    const html = renderToStaticMarkup(createElement(MaterialList, { assignments: [], currentFocus: null, feedback: [] }));
    expect(html).toContain("No assigned learning experiences yet");
    expect(html).not.toContain('role="progressbar"');
  });

  it("renders pending and completed records without exposing booking mutations", () => {
    const booking: StudentLessonBooking = { id: "b1", status: "REQUESTED", attendanceStatus: "NOT_RECORDED", absenceReviewStatus: "NOT_REPORTED", lesson, requestedAt: null, confirmedAt: null, declinedAt: null, cancelledAt: null, expiredAt: null };
    const html = renderToStaticMarkup(createElement(BookingList, { title: "My bookings", bookings: [
      booking,
      { ...booking, id: "b2", status: "CONFIRMED", lesson: { ...lesson, id: "completed", status: "COMPLETED" } },
    ], timeZone: "America/Sao_Paulo", now: new Date("2027-02-26T00:00:00.000Z"), emptyMessage: "No bookings" }));
    expect(html).toContain("Awaiting teacher confirmation");
    expect(html).toContain("Completed");
    expect(html).toContain("7:00 PM");
    expect(html).toContain("Local time (America/Sao_Paulo)");
    expect(html).toContain('href="/student/lessons/lesson-a"');
    expect(html).not.toContain("Request booking");
  });

  it("counts excused absences separately, without treating pending attendance as missed", () => {
    const base: StudentLessonBooking = { id: "b1", status: "CONFIRMED", attendanceStatus: "ATTENDED", absenceReviewStatus: "NOT_REPORTED", lesson: { ...lesson, status: "COMPLETED" }, requestedAt: null, confirmedAt: null, declinedAt: null, cancelledAt: null, expiredAt: null };
    const records: StudentLessonBooking[] = [
      base,
      { ...base, id: "b2", attendanceStatus: "MISSED", absenceReviewStatus: "REVIEW_COMPLETED", lesson: { ...base.lesson, id: "missed" } },
      { ...base, id: "b3", attendanceStatus: "EXCUSED_ABSENCE", absenceReviewStatus: "REVIEW_COMPLETED", lesson: { ...base.lesson, id: "excused" } },
      { ...base, id: "b4", attendanceStatus: "NOT_RECORDED", absenceReviewStatus: "UNDER_REVIEW", lesson: { ...base.lesson, id: "pending" } },
    ];
    const cancelled: StudentLessonBooking = { ...base, id: "b5", status: "CANCELLED", attendanceStatus: "NOT_RECORDED", absenceReviewStatus: "REVIEW_UNAVAILABLE", lesson: { ...lesson, id: "cancelled", status: "CANCELLED" } };
    const html = renderToStaticMarkup(createElement(MyClassesDashboard, { studentName: "Test Student", teacherName: "Teacher", timeZone: "UTC", nextClass: null, upcomingBookings: [], completedBookings: records, historicalBookings: [...records, cancelled] }));
    for (const [label, count] of [["Classes held", 4], ["Attended", 1], ["Missed", 1], ["Excused absences", 1]] as const) {
      expect(html).toMatch(new RegExp(`>${count}</dd><dt[^>]*>${label}</dt>`));
    }
    expect(html).toContain("Attendance not recorded: 1");
    expect(html).toContain("Attendance: Excused absence");
    expect(html).toContain('href="/student/lessons/excused/manage/absence"');
    expect(html).toContain("Review unavailable");
  });

  it("keeps booking controls only for lessons with capacity", () => {
    const available: AvailableStudentLesson = { ...lesson, remainingCapacity: 1 };
    const html = renderToStaticMarkup(createElement(AvailableLessons, { lessons: [
      available, { ...available, id: "full", remainingCapacity: 0 },
    ], timeZone: null }));
    expect(html).toContain('data-lesson="lesson-a"');
    expect(html).not.toContain('data-lesson="full"');
    expect(html).toContain("subject to teacher confirmation");
  });
});

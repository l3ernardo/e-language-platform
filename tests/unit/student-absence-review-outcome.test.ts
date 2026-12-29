import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AbsenceReviewOutcomeScreen } from "@/app/student/lessons/[lessonId]/absence-review-outcome";
import type { StudentAbsenceReviewOutcome, StudentLessonDetails } from "@/lib/booking/student-lesson-queries";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => createElement("a", { ...props, href }, children),
}));

const lesson: StudentLessonDetails = {
  id: "test-lesson", title: "First Encounters", kind: "INDIVIDUAL", status: "COMPLETED",
  startsAt: "2027-02-09T22:00:00Z", endsAt: "2027-02-09T23:00:00Z", timeZone: "UTC",
  teacher: { name: "Chris Gameiro", image: null }, remainingCapacity: 0,
  canRequestBooking: false, canCancelBooking: false, canNotifyAbsence: false,
  booking: null,
};

function render(outcome: StudentAbsenceReviewOutcome | null) {
  return renderToStaticMarkup(createElement(AbsenceReviewOutcomeScreen, { lesson, outcome, studentTimeZone: "America/Sao_Paulo" }));
}

describe("student absence review outcomes", () => {
  it.each([
    ["EXCUSED_ABSENCE", "NOT_USED", "Excused absence", "Not used"],
    ["EXCUSED_ABSENCE", "USED", "Excused absence", "Used"],
    ["MISSED", "NOT_USED", "Absent", "Not used"],
    ["MISSED", "USED", "Absent", "Used"],
  ] as const)("renders independent %s / %s outcomes", (attendanceStatus, classAccountingStatus, attendanceLabel, accountingLabel) => {
    const html = render({ attendanceStatus, classAccountingStatus, studentMessage: null });
    for (const label of ["Absence review", "Review completed", "First Encounters", "Chris Gameiro", "7:00 PM", "Local time", "Attendance", "Class accounting", attendanceLabel, accountingLabel, "Review outcome"]) expect(html).toContain(label);
    expect(html).toContain(attendanceStatus === "EXCUSED_ABSENCE" ? "Your absence has been excused." : "Your attendance has been recorded as absent.");
    expect(html).toContain(classAccountingStatus === "NOT_USED" ? "This class will not count as used." : "this class has been counted as used.");
    if (classAccountingStatus === "NOT_USED") {
      expect(html).toContain("Book another class");
      expect(html).toContain('href="/student/lessons/booking"');
    } else {
      expect(html).not.toContain("Book another class");
      expect(html).not.toContain('href="/student/lessons/booking"');
    }
    expect(html).toContain('href="/student/lessons"');
    expect(html).not.toContain("Under review");
    expect(html).not.toContain("Message from your teacher");
    expect(html).not.toContain("Notify my teacher");
  });

  it("renders an optional student-facing message as escaped plain text", () => {
    const html = render({ attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "Take care!\n<script>private</script>" });
    expect(html).toContain("Message from your teacher");
    expect(html).toContain("Take care!");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
  });

  it("shows a safe unavailable state without guessing a missing decision", () => {
    const html = render(null);
    expect(html).toContain("Review completed");
    expect(html).toContain("Review outcome unavailable");
    expect(html).not.toContain("Book another class");
    expect(html).not.toContain("Class accounting");
    expect(html).not.toContain("Under review");
  });
});

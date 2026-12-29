import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { canOpenBookingManagement, formatCancellationDeadline } from "@/app/student/lessons/[lessonId]/booking-management-ui";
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
  cancelledByStudent: false,
  assessment: null,
};

describe("student booking management presentation", () => {
  it("keeps management reachable inside the late absence window", () => {
    expect(canOpenBookingManagement({ booking, canCancelBooking: false, canNotifyAbsence: true })).toBe(true);
  });
  it("keeps an existing absence report and timely student cancellation receipt accessible", () => {
    expect(canOpenBookingManagement({ booking: { ...booking, absenceNotifiedAt: "2027-02-08T12:00:00Z" }, canCancelBooking: false, canNotifyAbsence: false })).toBe(true);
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

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BookingReceipt, BookingConfirmationNotice, formatConfirmationTarget } from "@/app/student/lessons/booking/booking-review-ui";
import { getBookingConfirmationDeadline, isBookingConfirmationExpired } from "@/lib/booking/booking-policy";

const summary = {
  teacherName: "Chris Gameiro",
  startsAt: "2027-02-11T22:00:00.000Z",
  endsAt: "2027-02-11T23:00:00.000Z",
  timeZone: "UTC",
  studentTimeZone: "America/Sao_Paulo",
};

describe("booking review and receipt", () => {
  it("uses the student time zone and exact three-hour cutoff", () => {
    const start = new Date(summary.startsAt);
    const cutoff = getBookingConfirmationDeadline(start);
    expect(cutoff.toISOString()).toBe("2027-02-11T19:00:00.000Z");
    expect(isBookingConfirmationExpired(start, new Date(cutoff.getTime() - 1))).toBe(false);
    expect(isBookingConfirmationExpired(start, cutoff)).toBe(true);
    expect(formatConfirmationTarget(summary)).toContain("4:00 PM");
    expect(renderToStaticMarkup(createElement(BookingConfirmationNotice, { summary }))).toContain("your request will expire");
  });

  it("shows a pending receipt, not automatic confirmation", () => {
    const markup = renderToStaticMarkup(createElement(BookingReceipt, { summary, status: "REQUESTED" }));
    expect(markup).toContain("Request sent!");
    expect(markup).toContain("Awaiting confirmation");
    expect(markup).toContain("Chris Gameiro");
    expect(markup).toContain("60 minutes");
    expect(markup).toContain("Confirmation expected by");
    expect(markup).toContain("Back to My Classes");
  });

  it("shows expired requests distinctly and omits the pending deadline", () => {
    const markup = renderToStaticMarkup(createElement(BookingReceipt, { summary, status: "EXPIRED" }));
    expect(markup).toContain("Request expired");
    expect(markup).not.toContain("Confirmation expected by");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  bookingUpdateMany: vi.fn(),
}));
vi.mock("@/lib/students/require-teacher", () => ({ requireTeacher: mocks.requireTeacher }));
vi.mock("@/lib/prisma", () => ({ prisma: { lessonBooking: { updateMany: mocks.bookingUpdateMany } } }));

import { updateLessonAttendance } from "@/lib/booking/attendance-service";

const bookingId = "550e8400-e29b-41d4-a716-446655440001";

describe("lesson attendance service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireTeacher.mockResolvedValue({ id: "teacher-1" });
    mocks.bookingUpdateMany.mockResolvedValue({ count: 1 });
  });

  it.each(["NOT_RECORDED", "ATTENDED", "MISSED"] as const)("records %s only for an eligible, unreviewed booking", async (status) => {
    expect(await updateLessonAttendance({ bookingId, status })).toEqual({ success: true, status });
    expect(mocks.bookingUpdateMany).toHaveBeenCalledWith({
      where: {
        id: bookingId, status: "CONFIRMED", absenceReviewVersion: 0,
        attendanceStatus: { not: "EXCUSED_ABSENCE" },
        lesson: { teacherId: "teacher-1", kind: "INDIVIDUAL", status: { in: ["PUBLISHED", "COMPLETED"] }, endsAt: { lte: expect.any(Date) } },
        student: { teacherId: "teacher-1" },
      },
      data: { attendanceStatus: status },
    });
  });

  it.each(["LATE", "EXCUSED_ABSENCE"])("rejects unsupported ordinary attendance value %s", async status => {
    expect(await updateLessonAttendance({ bookingId, status })).toMatchObject({ success: false, reason: "VALIDATION" });
    expect(mocks.bookingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a reviewed, inaccessible or ineligible booking without overwriting its outcomes", async () => {
    mocks.bookingUpdateMany.mockResolvedValue({ count: 0 });
    expect(await updateLessonAttendance({ bookingId, status: "ATTENDED" })).toMatchObject({ success: false, reason: "NOT_FOUND" });
  });
});

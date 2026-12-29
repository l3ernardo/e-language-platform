import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireStudentWorkspaceAccess: vi.fn(),
  preferencesFindUnique: vi.fn(),
  teacherFindUnique: vi.fn(),
  overridesFindMany: vi.fn(),
  lessonFindMany: vi.fn(),
  bookingFindMany: vi.fn(),
}));

vi.mock("@/lib/students/student-workspace", () => ({ requireStudentWorkspaceAccess: mocks.requireStudentWorkspaceAccess }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    teacherSchedulingPreferences: { findUnique: mocks.preferencesFindUnique },
    user: { findUnique: mocks.teacherFindUnique },
    availabilityDateOverride: { findMany: mocks.overridesFindMany },
    lesson: { findMany: mocks.lessonFindMany },
    lessonBooking: { findMany: mocks.bookingFindMany },
  },
}));

import { getStudentBookableAvailability } from "@/lib/booking/student-booking-availability";

const student = { id: "student-1", teacherId: "teacher-1", status: "ACTIVE" };
const preferences = {
  id: "preferences-1",
  timeZone: "UTC",
  individualLessonDurationMinutes: 45,
  weeklyIntervals: [{ dayOfWeek: "FRIDAY", startMinute: 540, endMinute: 720 }],
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-01T00:00:00.000Z"));
  vi.resetAllMocks();
  mocks.requireStudentWorkspaceAccess.mockResolvedValue({ student });
  mocks.preferencesFindUnique.mockResolvedValue(preferences);
  mocks.teacherFindUnique.mockResolvedValue({ name: "Assigned Teacher" });
  mocks.overridesFindMany.mockResolvedValue([]);
  mocks.lessonFindMany.mockResolvedValue([]);
  mocks.bookingFindMany.mockResolvedValue([]);
});

afterEach(() => vi.useRealTimers());

describe("student booking availability", () => {
  it("requires an assigned teacher", async () => {
    mocks.requireStudentWorkspaceAccess.mockResolvedValue({ student: { ...student, teacherId: null } });
    const result = await getStudentBookableAvailability();
    expect(result).toMatchObject({ status: "NO_TEACHER" });
    expect(mocks.preferencesFindUnique).not.toHaveBeenCalled();
  });

  it("returns only full-duration slots after the minimum notice window", async () => {
    const result = await getStudentBookableAvailability();
    expect(result.status).toBe("READY");
    if (result.status !== "READY") return;
    expect(result.teacherName).toBe("Assigned Teacher");
    expect(result.durationMinutes).toBe(45);
    expect(result.dates[0].date).toBe("2027-01-08");
    expect(result.dates[0].slots[0]).toMatchObject({ startTime: "09:00", endTime: "09:45" });
    expect(result.dates[0].slots.at(-1)).toMatchObject({ startTime: "11:15", endTime: "12:00" });
  });

  it("removes slots that conflict with existing teacher lessons and the current buffer", async () => {
    mocks.lessonFindMany.mockResolvedValue([
      { startsAt: new Date("2027-01-08T10:00:00.000Z"), endsAt: new Date("2027-01-08T11:00:00.000Z") },
    ]);
    const result = await getStudentBookableAvailability();
    expect(result.status).toBe("READY");
    if (result.status !== "READY") return;
    const firstDate = result.dates[0];
    expect(firstDate.slots.some((slot) => slot.startTime === "09:00")).toBe(true);
    expect(firstDate.slots.some((slot) => slot.startTime === "09:15")).toBe(false);
    expect(firstDate.slots.some((slot) => slot.startTime === "10:00")).toBe(false);
  });

  it("excludes times that conflict with the student's existing confirmed bookings", async () => {
    mocks.bookingFindMany.mockResolvedValue([
      { lesson: { startsAt: new Date("2027-01-08T10:00:00.000Z"), endsAt: new Date("2027-01-08T11:00:00.000Z") } },
    ]);
    const result = await getStudentBookableAvailability();
    expect(result.status).toBe("READY");
    if (result.status !== "READY") return;
    expect(result.dates[0].slots.some((slot) => slot.startTime === "09:00")).toBe(true);
    expect(result.dates[0].slots.some((slot) => slot.startTime === "09:15")).toBe(false);
  });

  it("does not offer booking when the teacher has not configured a fixed duration", async () => {
    mocks.preferencesFindUnique.mockResolvedValue({ ...preferences, individualLessonDurationMinutes: null });
    const result = await getStudentBookableAvailability();
    expect(result).toMatchObject({ status: "NOT_CONFIGURED" });
  });
});

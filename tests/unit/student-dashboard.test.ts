import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ access: vi.fn(), bookings: vi.fn(), feedback: vi.fn() }));
vi.mock("@/lib/students/student-workspace", () => ({ requireStudentWorkspaceAccess: mocks.access }));
vi.mock("@/lib/booking/student-lesson-queries", () => ({ getStudentLessonBookings: mocks.bookings }));
vi.mock("@/lib/prisma", () => ({ prisma: { teacherClassAssessment: { findMany: mocks.feedback } } }));
import { getStudentDashboard, getStudentPublishedFeedback } from "@/lib/students/student-dashboard";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({ student: { id: "student-a", name: "Emma Johnson", preferredName: "Em", timeZone: "UTC", currentFocus: "Speaking" }, user: { name: "Emma Johnson" } });
  mocks.bookings.mockResolvedValue([]);
  mocks.feedback.mockResolvedValue([]);
});

describe("student dashboard", () => {
  it("returns actual empty counts and the preferred name and focus", async () => {
    expect(await getStudentDashboard()).toMatchObject({ preferredName: "Em", currentFocus: "Speaking", classes: { completed: 0, upcoming: 0, nextClass: null }, latestFeedback: null });
  });
  it("does not read academic records after authorization fails", async () => {
    mocks.access.mockRejectedValue(new Error("Forbidden"));
    await expect(getStudentDashboard()).rejects.toThrow("Forbidden");
    expect(mocks.bookings).not.toHaveBeenCalled();
    expect(mocks.feedback).not.toHaveBeenCalled();
  });
  it("selects only published feedback metadata scoped to the student", async () => {
    const publishedAt = new Date("2026-12-01T12:00:00Z");
    mocks.feedback.mockResolvedValue([{ publishedAt, privateEvidence: "hidden", lessonBooking: { lesson: { id: "lesson-a", title: "Class", timeZone: "UTC" } } }]);
    expect(await getStudentPublishedFeedback()).toEqual([{ lessonId: "lesson-a", title: "Class", timeZone: "UTC", publishedAt: publishedAt.toISOString() }]);
    expect(mocks.feedback).toHaveBeenCalledWith(expect.objectContaining({
      where: { publishedAt: { not: null }, lessonBooking: { studentId: "student-a", status: "CONFIRMED", lesson: { kind: "INDIVIDUAL", endsAt: { lt: expect.any(Date) } } } },
    }));
    mocks.access.mockResolvedValue({ student: { id: "student-b" } });
    await getStudentPublishedFeedback();
    expect(mocks.feedback).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining({ lessonBooking: expect.objectContaining({ studentId: "student-b" }) }) }));
  });
});

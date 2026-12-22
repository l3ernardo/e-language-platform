import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ access: vi.fn(), bookings: vi.fn(), feedback: vi.fn(), latestFeedback: vi.fn(), assignments: vi.fn() }));
vi.mock("@/lib/students/student-workspace", () => ({ requireStudentWorkspaceAccess: mocks.access }));
vi.mock("@/lib/booking/student-lesson-queries", () => ({ getStudentLessonBookings: mocks.bookings }));
vi.mock("@/lib/prisma", () => ({ prisma: { teacherClassAssessment: { findMany: mocks.feedback, findFirst: mocks.latestFeedback } } }));
vi.mock("@/lib/assignments/list-my-assignments", () => ({ listMyAssignments: mocks.assignments }));
import { getStudentDashboard, getStudentPublishedFeedback, getStudentFeedbackPageData } from "@/lib/students/student-dashboard";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({ student: { id: "student-a", name: "Emma Johnson", preferredName: "Em", timeZone: "UTC", currentFocus: "Speaking" }, user: { name: "Emma Johnson" } });
  mocks.bookings.mockResolvedValue([]);
  mocks.feedback.mockResolvedValue([]);
  mocks.latestFeedback.mockResolvedValue(null);
  mocks.assignments.mockResolvedValue({ success: true, data: [] });
});

describe("student dashboard", () => {
  it("returns actual empty counts and the preferred name and focus", async () => {
    expect(await getStudentDashboard()).toMatchObject({ preferredName: "Em", currentFocus: "Speaking", classes: { completed: 0, upcoming: 0, nextClass: null }, latestFeedback: null, continueLearning: null, learningUnavailable: false });
  });
  it("does not read academic records after authorization fails", async () => {
    mocks.access.mockRejectedValue(new Error("Forbidden"));
    await expect(getStudentDashboard()).rejects.toThrow("Forbidden");
    expect(mocks.bookings).not.toHaveBeenCalled();
    expect(mocks.feedback).not.toHaveBeenCalled();
    expect(mocks.latestFeedback).not.toHaveBeenCalled();
    expect(mocks.assignments).not.toHaveBeenCalled();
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
  it("projects only published preview fields and real assigned material", async () => {
    const startsAt = new Date("2026-12-01T10:00:00Z");
    const publishedAt = new Date("2026-12-01T12:00:00Z");
    mocks.latestFeedback.mockResolvedValue({
      publishedAt, strengths: " Clear speech ", areasForImprovement: " ", nextSteps: "Practise questions",
      privateEvidence: "hidden",
      lessonBooking: { lesson: { id: "lesson-a", title: "Conversation", timeZone: "UTC", startsAt } },
    });
    mocks.assignments.mockResolvedValue({ success: true, data: [{ id: "a", capsuleTitle: "Greetings", status: "ACTIVE", assignedAt: startsAt, progress: { state: "IN_PROGRESS" } }] });
    const data = await getStudentDashboard();
    expect(data.latestFeedback).toEqual({ lessonId: "lesson-a", title: "Conversation", timeZone: "UTC", lessonDate: startsAt.toISOString(), publishedAt: publishedAt.toISOString(), strengths: "Clear speech", areasForImprovement: null, nextSteps: "Practise questions" });
    expect(data.continueLearning).toEqual({ id: "a", title: "Greetings" });
    expect(mocks.latestFeedback).toHaveBeenCalledWith({
      where: { publishedAt: { not: null }, lessonBooking: { studentId: "student-a", status: "CONFIRMED", lesson: { kind: "INDIVIDUAL", endsAt: { lt: expect.any(Date) } } } },
      select: { publishedAt: true, strengths: true, areasForImprovement: true, nextSteps: true, lessonBooking: { select: { lesson: { select: { id: true, title: true, timeZone: true, startsAt: true } } } } },
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    });
  });

  it("does not show an unpublished preview or invent learning data on failure", async () => {
    mocks.latestFeedback.mockResolvedValue({ publishedAt: null });
    mocks.assignments.mockResolvedValue({ success: false, code: "INTERNAL_ERROR", message: "Unavailable" });
    expect(await getStudentDashboard()).toMatchObject({ latestFeedback: null, continueLearning: null, learningUnavailable: true });
  });

  it("returns only the authenticated student's published feedback previews in history order", async () => {
    const publishedAt = new Date("2026-12-01T12:00:00Z");
    const lesson = { id: "lesson-a", title: "Conversation", timeZone: "UTC", startsAt: new Date("2026-12-01T10:00:00Z") };
    mocks.feedback.mockResolvedValue([
      { publishedAt, strengths: " Clear speech ", areasForImprovement: null, nextSteps: "Practise", privateEvidence: "hidden", lessonBooking: { lesson } },
      { publishedAt: null, strengths: "Draft", lessonBooking: { lesson } },
      { publishedAt: new Date("2026-11-30T12:00:00Z"), strengths: "Earlier", areasForImprovement: "  ", nextSteps: null, lessonBooking: { lesson: { ...lesson, id: "lesson-b" } } },
    ]);
    expect(await getStudentFeedbackPageData()).toEqual({
      currentFocus: "Speaking",
      feedback: [
        { lessonId: "lesson-a", title: "Conversation", timeZone: "UTC", lessonDate: lesson.startsAt.toISOString(), publishedAt: publishedAt.toISOString(), strengths: "Clear speech", areasForImprovement: null, nextSteps: "Practise" },
        { lessonId: "lesson-b", title: "Conversation", timeZone: "UTC", lessonDate: lesson.startsAt.toISOString(), publishedAt: "2026-11-30T12:00:00.000Z", strengths: "Earlier", areasForImprovement: null, nextSteps: null },
      ],
    });
    expect(mocks.feedback).toHaveBeenCalledWith({
      where: { publishedAt: { not: null }, lessonBooking: { studentId: "student-a", status: "CONFIRMED", lesson: { kind: "INDIVIDUAL", endsAt: { lt: expect.any(Date) } } } },
      select: { publishedAt: true, strengths: true, areasForImprovement: true, nextSteps: true, lessonBooking: { select: { lesson: { select: { id: true, title: true, timeZone: true, startsAt: true } } } } },
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    });
  });

  it("does not query feedback history for an unauthorized student", async () => {
    mocks.access.mockRejectedValue(new Error("Forbidden"));
    await expect(getStudentFeedbackPageData()).rejects.toThrow("Forbidden");
    expect(mocks.feedback).not.toHaveBeenCalled();
  });

  it("keeps only confirmed upcoming and genuinely completed classes in the counts", async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();
    const later = new Date(Date.now() + 172800000).toISOString();
    const booking = (id: string, status: string, lessonStatus: string, startsAt: string, endsAt: string) => ({ status, lesson: { id, title: id, status: lessonStatus, startsAt, endsAt, timeZone: "UTC" } });
    mocks.bookings.mockResolvedValue([
      booking("completed", "CONFIRMED", "COMPLETED", past, past),
      booking("pending", "REQUESTED", "PUBLISHED", future, later),
      booking("cancelled", "CANCELLED", "PUBLISHED", future, later),
      booking("second", "CONFIRMED", "PUBLISHED", later, later),
      booking("first", "CONFIRMED", "PUBLISHED", future, later),
    ]);
    expect((await getStudentDashboard()).classes).toMatchObject({ completed: 1, upcoming: 2, nextClass: { id: "first" } });
  });
});

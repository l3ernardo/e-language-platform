import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireStudentWorkspaceAccess: vi.fn(),
  lessonMeetingFindFirst: vi.fn(),
}));

vi.mock("@/lib/students/student-workspace", () => ({
  requireStudentWorkspaceAccess:
    mocks.requireStudentWorkspaceAccess,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    lessonMeeting: {
      findFirst: mocks.lessonMeetingFindFirst,
    },
  },
}));

import {
  getStudentMeetingAccess,
} from "@/lib/meetings/student-meeting-access";

const lessonId = "550e8400-e29b-41d4-a716-446655440001";
const studentId = "550e8400-e29b-41d4-a716-446655440002";
const teacherId = "teacher-1";

const now = new Date("2026-12-07T12:00:00.000Z");

const meeting = {
  meetingUrl: "https://meet.google.com/abc-defg-hij",
  provider: "GOOGLE_MEET" as const,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);

  vi.resetAllMocks();

  mocks.requireStudentWorkspaceAccess.mockResolvedValue({
    user: {
      id: "student-user-1",
      role: "STUDENT",
    },
    student: {
      id: studentId,
      teacherId,
      status: "ACTIVE",
    },
  });

  mocks.lessonMeetingFindFirst.mockResolvedValue(meeting);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("student meeting access", () => {
  it("returns the meeting URL when the student is eligible", async () => {
    const result = await getStudentMeetingAccess({ lessonId });

    expect(result).toEqual({
      success: true,
      data: meeting,
    });

    expect(mocks.lessonMeetingFindFirst).toHaveBeenCalledTimes(1);
  });

  it("restricts access to the student's assigned teacher", async () => {
    await getStudentMeetingAccess({ lessonId })

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.teacherId).toBe(teacherId);
  });

  it("requires a published lesson", async () => {
    await getStudentMeetingAccess({ lessonId })

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.status).toBe("PUBLISHED");
  });

  it("requires the student's own confirmed booking", async () => {

    await getStudentMeetingAccess({ lessonId });

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.bookings).toEqual({
      some: {
        studentId,
        status: "CONFIRMED",
      },
    });
  });

  it("opens access 15 minutes before the lesson starts", async () => {
    await getStudentMeetingAccess({ lessonId });

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.startsAt.lte).toEqual(
      new Date(now.getTime() + 15 * 60 * 1000),
    );
  });

  it("closes access at the scheduled lesson end", async () => {
    await getStudentMeetingAccess({ lessonId });

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.endsAt.gt).toEqual(now);
  });

  it("requires an active teacher account", async () => {
    await getStudentMeetingAccess({ lessonId });

    const query = mocks.lessonMeetingFindFirst.mock.calls[0][0];

    expect(query.where.lesson.is.teacher.is).toMatchObject({
      role: "TEACHER",
    });

    expect(query.where.lesson.is.teacher.is.OR).toEqual([
      { banned: false },
      { banned: null },
      {
        banned: true,
        banExpires: { lt: now },
      },
    ]);
  });

  it("does not query meetings when the student has no assigned teacher", async () => {
    mocks.requireStudentWorkspaceAccess.mockResolvedValue({
      user: {
        id: "student-user-1",
        role: "STUDENT",
      },
      student: {
        id: studentId,
        teacherId: null,
        status: "ACTIVE",
      },
    });

    const result = await getStudentMeetingAccess({ lessonId });

    expect(result).toMatchObject({
      success: false,
      reason: "NOT_AVAILABLE",
    });

    expect(mocks.lessonMeetingFindFirst).not.toHaveBeenCalled();
  });

  it("rejects invalid lesson identifiers before querying meetings", async () => {
    const result = await getStudentMeetingAccess("invalid-id");

    expect(result).toMatchObject({
      success: false,
      reason: "VALIDATION",
    });

    expect(mocks.lessonMeetingFindFirst).not.toHaveBeenCalled();
  });

  it("does not return a meeting when no eligible meeting exists", async () => {
    mocks.lessonMeetingFindFirst.mockResolvedValue(null);

    const result = await getStudentMeetingAccess({ lessonId });

    expect(result).toEqual({
      success: false,
      reason: "NOT_AVAILABLE",
      message: "The meeting is not available to you at this time.",
    });
  });

  it("does not query meeting data when workspace authorization fails", async () => {
    mocks.requireStudentWorkspaceAccess.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      getStudentMeetingAccess({ lessonId }),
    ).rejects.toThrow("Forbidden");

    expect(mocks.lessonMeetingFindFirst).not.toHaveBeenCalled();
  });
});
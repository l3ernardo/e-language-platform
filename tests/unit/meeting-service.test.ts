import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  queryRaw: vi.fn(),
  transaction: vi.fn(),

  meetingFindUnique: vi.fn(),
  meetingCreate: vi.fn(),
  meetingUpdateMany: vi.fn(),
  meetingFindUniqueOrThrow: vi.fn(),
  meetingDeleteMany: vi.fn(),

  lockedTeacher: null as null | {
    id: string;
    role: string;
    banned: boolean | null;
    banExpires: Date | null;
  },

  lockedLesson: null as null | {
    id: string;
    teacherId: string;
    status: string;
  },
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mocks.requireTeacher,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
  },
}));

import {
  configureLessonMeeting,
  removeLessonMeeting,
} from "@/lib/meetings/meeting-service";

const teacherId = "teacher-a";
const lessonId = "550e8400-e29b-41d4-a716-446655440001";
const meetingUrl = "https://meet.google.com/abc-defg-hij";

const tx = {
  $queryRaw: mocks.queryRaw,
  lessonMeeting: {
    findUnique: mocks.meetingFindUnique,
    create: mocks.meetingCreate,
    updateMany: mocks.meetingUpdateMany,
    findUniqueOrThrow: mocks.meetingFindUniqueOrThrow,
    deleteMany: mocks.meetingDeleteMany,
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.lockedTeacher = {
    id: teacherId,
    role: "TEACHER",
    banned: false,
    banExpires: null,
  };

  mocks.lockedLesson = {
    id: lessonId,
    teacherId,
    status: "PUBLISHED",
  };

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
  });

  mocks.queryRaw.mockImplementation(
    (strings: TemplateStringsArray) => {
      const sql = strings.join(" ");

      if (sql.includes('FROM "user"')) {
        return Promise.resolve(
          mocks.lockedTeacher ? [mocks.lockedTeacher] : [],
        );
      }

      if (sql.includes('FROM "Lesson"')) {
        return Promise.resolve(
          mocks.lockedLesson ? [mocks.lockedLesson] : [],
        );
      }

      throw new Error(`Unexpected SQL query: ${sql}`);
    },
  );

  mocks.transaction.mockImplementation(
    async (
      callback: (transaction: typeof tx) => Promise<unknown>,
    ) => callback(tx),
  );

  mocks.meetingFindUnique.mockResolvedValue(null);

  mocks.meetingCreate.mockResolvedValue({
    id: "meeting-a",
  });

  mocks.meetingUpdateMany.mockResolvedValue({
    count: 1,
  });

  mocks.meetingFindUniqueOrThrow.mockResolvedValue({
    lessonId,
    provider: "GOOGLE_MEET",
    meetingUrl,
    revision: 0,
  });

  mocks.meetingDeleteMany.mockResolvedValue({
    count: 1,
  });
});

describe("configureLessonMeeting", () => {
  it("creates a meeting for a teacher-owned lesson", async () => {
    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 0,
    });

    expect(result).toEqual({
      success: true,
      meeting: {
        lessonId,
        provider: "GOOGLE_MEET",
        meetingUrl,
        revision: 0,
      },
    });

    expect(mocks.queryRaw).toHaveBeenCalledTimes(2);

    const teacherLockSql =
      mocks.queryRaw.mock.calls[0][0].join(" ");

    const lessonLockSql =
      mocks.queryRaw.mock.calls[1][0].join(" ");

    expect(teacherLockSql).toContain('FROM "user"');
    expect(teacherLockSql).toContain("FOR UPDATE");
    expect(lessonLockSql).toContain('FROM "Lesson"');
    expect(lessonLockSql).toContain("FOR UPDATE");

    expect(mocks.meetingCreate).toHaveBeenCalledWith({
      data: {
        lessonId,
        meetingUrl,
      },
    });
  });

  it("replaces an existing meeting and increments its revision", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 2,
    });

    mocks.meetingFindUniqueOrThrow.mockResolvedValue({
      lessonId,
      provider: "GOOGLE_MEET",
      meetingUrl,
      revision: 3,
    });

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 2,
    });

    expect(result).toEqual({
      success: true,
      meeting: {
        lessonId,
        provider: "GOOGLE_MEET",
        meetingUrl,
        revision: 3,
      },
    });

    expect(mocks.meetingUpdateMany).toHaveBeenCalledWith({
      where: {
        id: "meeting-a",
        revision: 2,
      },
      data: {
        meetingUrl,
        revision: {
          increment: 1,
        },
      },
    });

    expect(mocks.meetingCreate).not.toHaveBeenCalled();
  });

  it("rejects invalid input without opening a transaction", async () => {
    const result = await configureLessonMeeting({
      lessonId: "invalid-id",
      meetingUrl,
      revision: 0,
    });

    expect(result).toEqual({
      success: false,
      reason: "INVALID_INPUT",
    });

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects an inactive teacher account while holding the account lock", async () => {
    mocks.lockedTeacher = {
      id: teacherId,
      role: "TEACHER",
      banned: true,
      banExpires: null,
    };

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 0,
    });

    expect(result).toEqual({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(mocks.queryRaw).toHaveBeenCalledTimes(1);
    expect(mocks.meetingCreate).not.toHaveBeenCalled();
  });

  it("rejects a teacher whose database role has changed", async () => {
    mocks.lockedTeacher = {
      id: teacherId,
      role: "STUDENT",
      banned: false,
      banExpires: null,
    };

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 0,
    });

    expect(result).toEqual({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(mocks.meetingCreate).not.toHaveBeenCalled();
  });

  it("does not configure a lesson owned by another teacher", async () => {
    mocks.lockedLesson = null;

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 0,
    });

    expect(result).toEqual({
      success: false,
      reason: "LESSON_NOT_FOUND",
    });

    expect(mocks.meetingCreate).not.toHaveBeenCalled();
  });

  it.each(["CANCELLED", "COMPLETED"])(
    "rejects configuration for a %s lesson",
    async (status) => {
      mocks.lockedLesson = {
        id: lessonId,
        teacherId,
        status,
      };

      const result = await configureLessonMeeting({
        lessonId,
        meetingUrl,
        revision: 0,
      });

      expect(result).toEqual({
        success: false,
        reason: "INVALID_LESSON_STATUS",
      });

      expect(mocks.meetingCreate).not.toHaveBeenCalled();
    },
  );

  it("rejects a stale meeting revision", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 3,
    });

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 2,
    });

    expect(result).toEqual({
      success: false,
      reason: "CONFLICT",
    });

    expect(mocks.meetingUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a concurrent update when no row is updated", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 2,
    });

    mocks.meetingUpdateMany.mockResolvedValue({
      count: 0,
    });

    const result = await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 2,
    });

    expect(result).toEqual({
      success: false,
      reason: "CONFLICT",
    });
  });
});

describe("removeLessonMeeting", () => {
  it("removes the meeting using its current revision", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 2,
    });

    const result = await removeLessonMeeting({
      lessonId,
      revision: 2,
    });

    expect(result).toEqual({
      success: true,
    });

    expect(mocks.meetingDeleteMany).toHaveBeenCalledWith({
      where: {
        id: "meeting-a",
        revision: 2,
      },
    });

    expect(mocks.queryRaw).toHaveBeenCalledTimes(2);
  });

  it("rejects removal when the lesson is not owned by the teacher", async () => {
    mocks.lockedLesson = null;

    const result = await removeLessonMeeting({
      lessonId,
      revision: 2,
    });

    expect(result).toEqual({
      success: false,
      reason: "LESSON_NOT_FOUND",
    });

    expect(mocks.meetingDeleteMany).not.toHaveBeenCalled();
  });

  it("rejects removal when no meeting exists", async () => {
    const result = await removeLessonMeeting({
      lessonId,
      revision: 0,
    });

    expect(result).toEqual({
      success: false,
      reason: "MEETING_NOT_FOUND",
    });

    expect(mocks.meetingDeleteMany).not.toHaveBeenCalled();
  });

  it("rejects removal with a stale revision", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 3,
    });

    const result = await removeLessonMeeting({
      lessonId,
      revision: 2,
    });

    expect(result).toEqual({
      success: false,
      reason: "CONFLICT",
    });

    expect(mocks.meetingDeleteMany).not.toHaveBeenCalled();
  });

  it("rejects removal when the teacher account is suspended", async () => {
    mocks.lockedTeacher = {
      id: teacherId,
      role: "TEACHER",
      banned: true,
      banExpires: null,
    };

    const result = await removeLessonMeeting({
      lessonId,
      revision: 2,
    });

    expect(result).toEqual({
      success: false,
      reason: "FORBIDDEN",
    });

    expect(mocks.meetingDeleteMany).not.toHaveBeenCalled();
  });

  it("does not modify lesson or booking records", async () => {
    mocks.meetingFindUnique.mockResolvedValue({
      id: "meeting-a",
      revision: 2,
    });

    await configureLessonMeeting({
      lessonId,
      meetingUrl,
      revision: 2,
    });

    await removeLessonMeeting({
      lessonId,
      revision: 2,
    });

    // The transaction only exposes meeting mutations.
    expect(mocks.meetingCreate).not.toHaveBeenCalled();
  });
});
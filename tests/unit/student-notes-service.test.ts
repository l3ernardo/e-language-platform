
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  requireTeacher: vi.fn(),
  transaction: vi.fn(),
  findStudent: vi.fn(),
  findNotes: vi.fn(),
  createNote: vi.fn(),
  updateNote: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,

    studentTeacherNote: {
      findMany: mocks.findNotes,
      updateMany: mocks.updateNote,
    },
  },
}));

vi.mock(
  "@/lib/students/require-teacher",
  () => ({
    requireTeacher: mocks.requireTeacher,
  }),
);

import {
  createStudentTeacherNote,
  getStudentTeacherNotes,
  updateStudentTeacherNote,
} from "@/lib/students/student-notes-service";

const teacherId = "teacher-1";
const studentId = "student-1";
const noteId = "note-1";

const note = {
  id: noteId,
  studentId,
  authorId: teacherId,

  content: "Initial academic observation.",

  revision: 0,

  createdAt: new Date(
    "2026-12-08T12:00:00Z",
  ),

  updatedAt: new Date(
    "2026-12-08T12:00:00Z",
  ),

  author: {
    id: teacherId,
    name: "Test Teacher",
  },
};

beforeEach(() => {
  vi.resetAllMocks();

  mocks.requireTeacher.mockResolvedValue({
    id: teacherId,
    role: "TEACHER",
  });

  mocks.findStudent.mockResolvedValue({
    id: studentId,
  });

  mocks.createNote.mockResolvedValue(note);

  mocks.findNotes.mockResolvedValue([
    note,
  ]);

  mocks.updateNote.mockResolvedValue({
    count: 1,
  });

  mocks.transaction.mockImplementation(
    async (callback) =>
      callback({
        student: {
          findFirst: mocks.findStudent,
        },

        studentTeacherNote: {
          create: mocks.createNote,
        },
      }),
  );
});

describe("student private notes", () => {
  it("creates a private note for an owned student", async () => {
    const result =
      await createStudentTeacherNote(
        studentId,
        {
          content: note.content,
        },
      );

    expect(result.success).toBe(true);

    expect(
      mocks.findStudent,
    ).toHaveBeenCalledWith({
      where: {
        id: studentId,
        teacherId,
      },

      select: {
        id: true,
      },
    });

    expect(
      mocks.createNote,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          studentId,
          authorId: teacherId,
          content: note.content,
        },
      }),
    );
  });

  it("trims note content", async () => {
    await createStudentTeacherNote(
      studentId,
      {
        content: "  Example note.  ",
      },
    );

    expect(
      mocks.createNote,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          studentId,
          authorId: teacherId,
          content: "Example note.",
        },
      }),
    );
  });

  it("rejects blank notes", async () => {
    const result =
      await createStudentTeacherNote(
        studentId,
        {
          content: "   ",
        },
      );

    expect(result.success).toBe(false);

    expect(
      mocks.createNote,
    ).not.toHaveBeenCalled();
  });

  it("rejects notes over 5000 characters", async () => {
    const result =
      await createStudentTeacherNote(
        studentId,
        {
          content: "a".repeat(5001),
        },
      );

    expect(result.success).toBe(false);

    expect(
      mocks.createNote,
    ).not.toHaveBeenCalled();
  });

  it("rejects notes for an unauthorized student", async () => {
    mocks.findStudent.mockResolvedValueOnce(
      null,
    );

    const result =
      await createStudentTeacherNote(
        "foreign-student",
        {
          content: "Unauthorized note.",
        },
      );

    expect(result.success).toBe(false);

    expect(
      mocks.createNote,
    ).not.toHaveBeenCalled();
  });

  it("ignores injected author and ownership fields", async () => {
    await createStudentTeacherNote(
      studentId,
      {
        content: note.content,

        authorId: "another-teacher",
        studentId: "another-student",
        revision: 20,
      },
    );

    expect(
      mocks.createNote,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          studentId,
          authorId: teacherId,
          content: note.content,
        },
      }),
    );
  });

  it("retrieves notes using teacher ownership", async () => {
    const result =
      await getStudentTeacherNotes(studentId);

    expect(
      mocks.findNotes,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          studentId,

          student: {
            teacherId,
          },
        },

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      }),
    );

    expect(result).toHaveLength(1);

    expect(result[0]?.canEdit).toBe(true);
  });

  it("does not permit editing another author's note", async () => {
    mocks.findNotes.mockResolvedValueOnce([
      {
        ...note,
        authorId: "previous-teacher",
      },
    ]);

    const result =
      await getStudentTeacherNotes(studentId);

    expect(result[0]?.canEdit).toBe(false);
  });

  it("updates an owned note at the expected revision", async () => {
    const result =
      await updateStudentTeacherNote(
        studentId,
        noteId,
        {
          content: "Updated observation.",
          expectedRevision: 0,
        },
      );

    expect(result.success).toBe(true);

    expect(
      mocks.updateNote,
    ).toHaveBeenCalledWith({
      where: {
        id: noteId,
        studentId,
        authorId: teacherId,
        revision: 0,

        student: {
          teacherId,
        },
      },

      data: {
        content: "Updated observation.",

        revision: {
          increment: 1,
        },
      },
    });
  });

  it("rejects a stale or unauthorized note update", async () => {
    mocks.updateNote.mockResolvedValueOnce({
      count: 0,
    });

    const result =
      await updateStudentTeacherNote(
        studentId,
        noteId,
        {
          content: "Stale observation.",
          expectedRevision: 0,
        },
      );

    expect(result).toMatchObject({
      success: false,
      code: "CONFLICT",
    });
  });

  it("rejects an invalid note revision", async () => {
    const result =
      await updateStudentTeacherNote(
        studentId,
        noteId,
        {
          content: "Invalid revision.",
          expectedRevision: -1,
        },
      );

    expect(result.success).toBe(false);

    expect(
      mocks.updateNote,
    ).not.toHaveBeenCalled();
  });

  it("rejects requests without teacher authorization", async () => {
    mocks.requireTeacher.mockRejectedValueOnce(
      new Error("Unauthorized"),
    );

    await expect(
      createStudentTeacherNote(
        studentId,
        {
          content: "Unauthorized note.",
        },
      ),
    ).rejects.toThrow("Unauthorized");

    expect(
      mocks.transaction,
    ).not.toHaveBeenCalled();
  });
});

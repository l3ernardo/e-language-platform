
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockRequireTeacher, mockPrisma, mockTx } = vi.hoisted(() => {
  const tx = {
    lessonBooking: {
      findFirst: vi.fn(),
    },
    lessonTranscript: {
      findFirst: vi.fn(),
    },
    teacherClassAssessment: {
      upsert: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  };

  const prismaMock = {
    lessonBooking: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    student: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(
      (callback: (transaction: typeof tx) => unknown) =>
        Promise.resolve(callback(tx)),
    ),
  };

  return {
    mockRequireTeacher: vi.fn(),
    mockPrisma: prismaMock,
    mockTx: tx,
  };
});

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/students/require-teacher", () => ({
  requireTeacher: mockRequireTeacher,
}));

import {
  getTeacherClassAssessmentContext,
  getStudentClassAssessments,
  publishTeacherClassAssessment,
  saveTeacherClassAssessment,
} from "@/lib/booking/teacher-class-assessment-service";
import { ContentServiceError } from "@/lib/content/content-service-errors";

const teacher = {
  id: "teacher-1",
};

const booking = {
  id: "booking-1",
};

const assessmentInput = {
  lessonBookingId: "booking-1",
  observations: "  Good participation  ",
  strengths: "  Clear communication  ",
  areasForImprovement: "  Grammar  ",
  pronunciationNotes: "  Work on vowel sounds  ",
  nextSteps: "  Practice speaking  ",
};

const normalizedAssessmentData = {
  observations: "Good participation",
  strengths: "Clear communication",
  areasForImprovement: "Grammar",
  pronunciationNotes: "Work on vowel sounds",
  nextSteps: "Practice speaking",
};

describe("teacher-class-assessment-service", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockRequireTeacher.mockResolvedValue(teacher);

    mockTx.lessonBooking.findFirst.mockResolvedValue(booking);
    mockTx.lessonTranscript.findFirst.mockResolvedValue({
      id: "transcript-1",
    });
    mockTx.teacherClassAssessment.upsert.mockResolvedValue({
      id: "assessment-1",
      lessonBookingId: "booking-1",
      teacherId: teacher.id,
      ...normalizedAssessmentData,
    });

    mockPrisma.lessonBooking.findFirst.mockResolvedValue(null);
    mockPrisma.lessonBooking.findMany.mockResolvedValue([]);
    mockPrisma.student.findFirst.mockResolvedValue({ id: "student-1" });
    mockTx.teacherClassAssessment.findFirst.mockResolvedValue({
      id: "assessment-1",
      observations: "Good work",
      strengths: null,
      areasForImprovement: null,
      pronunciationNotes: null,
      nextSteps: null,
    });
    mockTx.teacherClassAssessment.update.mockResolvedValue({
      id: "assessment-1",
      publishedAt: new Date("2026-12-16T12:00:00Z"),
    });

    mockPrisma.$transaction.mockImplementation(
      (callback: (transaction: typeof mockTx) => unknown) =>
        Promise.resolve(callback(mockTx)),
    );
  });

  describe("getTeacherClassAssessmentContext", () => {
    it("retrieves the assessment context for the authenticated teacher", async () => {
      const context = {
        id: "booking-1",
        student: {
          id: "student-1",
          name: "Student",
        },
        lesson: {
          id: "lesson-1",
          title: "English lesson",
          startsAt: new Date("2026-12-10T10:00:00Z"),
          endsAt: new Date("2026-12-10T11:00:00Z"),
        },
        transcripts: [],
        assessment: null,
      };

      mockPrisma.lessonBooking.findFirst.mockResolvedValue(context);

      const result =
        await getTeacherClassAssessmentContext("booking-1");

      expect(mockRequireTeacher).toHaveBeenCalledOnce();

      expect(mockPrisma.lessonBooking.findFirst).toHaveBeenCalledWith({
        where: {
          id: "booking-1",
          status: "CONFIRMED",
          lesson: {
            teacherId: teacher.id,
            kind: "INDIVIDUAL",
            endsAt: {
              lt: expect.any(Date),
            },
          },
        },
        select: {
          id: true,
          student: {
            select: {
              id: true,
              name: true,
            },
          },
          lesson: {
            select: {
              id: true,
              title: true,
              startsAt: true,
              endsAt: true,
            },
          },
          transcripts: {
            select: {
              id: true,
              createdAt: true,
              asset: {
                select: {
                  id: true,
                  originalFilename: true,
                  status: true,
                },
              },
            },
            orderBy: {
              createdAt: "desc",
            },
          },
          assessment: true,
        },
      });

      expect(result).toEqual(context);
    });

    it("returns null when the booking is not eligible or not owned by the teacher", async () => {
      mockPrisma.lessonBooking.findFirst.mockResolvedValue(null);

      const result =
        await getTeacherClassAssessmentContext("booking-1");

      expect(result).toBeNull();
    });
  });

  describe("saveTeacherClassAssessment", () => {
    it("creates an assessment with normalized text and the authenticated teacher identity", async () => {
      const result = await saveTeacherClassAssessment(assessmentInput);

      expect(mockRequireTeacher).toHaveBeenCalledOnce();

      expect(mockTx.lessonBooking.findFirst).toHaveBeenCalledWith({
        where: {
          id: "booking-1",
          status: "CONFIRMED",
          lesson: {
            teacherId: teacher.id,
            kind: "INDIVIDUAL",
            endsAt: {
              lt: expect.any(Date),
            },
          },
        },
        select: {
          id: true,
        },
      });

      expect(mockTx.lessonTranscript.findFirst).not.toHaveBeenCalled();

      expect(mockTx.teacherClassAssessment.upsert).toHaveBeenCalledWith({
        where: {
          lessonBookingId: "booking-1",
        },
        create: {
          lessonBookingId: "booking-1",
          teacherId: teacher.id,
          sourceTranscriptId: null,
          ...normalizedAssessmentData,
          publishedAt: null,
        },
        update: {
          ...normalizedAssessmentData,
          publishedAt: null,
        },
      });

      expect(result).toMatchObject({
        id: "assessment-1",
        teacherId: teacher.id,
      });
    });

    it("converts empty or whitespace-only fields to null", async () => {
      const input = {
        lessonBookingId: "booking-1",
        observations: "   ",
        strengths: "",
        areasForImprovement: null,
        pronunciationNotes: "  ",
        nextSteps: "Keep practicing",
      };

      await saveTeacherClassAssessment(input);

      expect(mockTx.teacherClassAssessment.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            observations: null,
            strengths: null,
            areasForImprovement: null,
            pronunciationNotes: null,
            nextSteps: "Keep practicing",
          }),
          update: {
            observations: null,
            strengths: null,
            areasForImprovement: null,
            pronunciationNotes: null,
            nextSteps: "Keep practicing",
            publishedAt: null,
          },
        }),
      );
    });

    it("creates an assessment associated with a valid transcript", async () => {
      const input = {
        ...assessmentInput,
        sourceTranscriptId: "transcript-1",
      };

      await saveTeacherClassAssessment(input);

      expect(mockTx.lessonTranscript.findFirst).toHaveBeenCalledWith({
        where: {
          id: "transcript-1",
          lessonBookingId: "booking-1",
          asset: {
            status: "READY",
          },
        },
        select: {
          id: true,
        },
      });

      expect(mockTx.teacherClassAssessment.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            sourceTranscriptId: "transcript-1",
          }),
        }),
      );
    });

    it("rejects an ineligible booking", async () => {
      mockTx.lessonBooking.findFirst.mockResolvedValue(null);

      const result = saveTeacherClassAssessment(assessmentInput);

      await expect(result).rejects.toThrow(ContentServiceError);
      await expect(result).rejects.toThrow(
        "Lesson booking not found or not eligible for assessment.",
      );

      expect(mockTx.lessonTranscript.findFirst).not.toHaveBeenCalled();
      expect(mockTx.teacherClassAssessment.upsert).not.toHaveBeenCalled();
    });

    it("rejects a transcript that does not belong to the booking or is not READY", async () => {
      mockTx.lessonTranscript.findFirst.mockResolvedValue(null);

      const input = {
        ...assessmentInput,
        sourceTranscriptId: "transcript-1",
      };

      await expect(
        saveTeacherClassAssessment(input),
      ).rejects.toThrow(ContentServiceError);

      expect(mockTx.teacherClassAssessment.upsert).not.toHaveBeenCalled();
    });

    it("rejects a transcript that cannot be selected for the assessment", async () => {
      mockTx.lessonTranscript.findFirst.mockResolvedValue(null);

      const input = {
        ...assessmentInput,
        sourceTranscriptId: "another-booking-transcript",
      };

      await expect(
        saveTeacherClassAssessment(input),
      ).rejects.toThrow(
        "The selected transcript is not available for this assessment.",
      );

      expect(mockTx.teacherClassAssessment.upsert).not.toHaveBeenCalled();
    });

    it("preserves the existing teacher identity when updating an assessment", async () => {
      await saveTeacherClassAssessment(assessmentInput);

      const upsertArguments =
        mockTx.teacherClassAssessment.upsert.mock.calls[0][0];

      expect(upsertArguments.update).not.toHaveProperty("teacherId");
      expect(upsertArguments.create.teacherId).toBe(teacher.id);
    });

    it("does not overwrite the existing transcript association when the input omits it", async () => {
      await saveTeacherClassAssessment(assessmentInput);

      const upsertArguments =
        mockTx.teacherClassAssessment.upsert.mock.calls[0][0];

      expect(upsertArguments.update).not.toHaveProperty(
        "sourceTranscriptId",
      );
    });

    it("clears the transcript association when null is explicitly supplied", async () => {
      const input = {
        ...assessmentInput,
        sourceTranscriptId: null,
      };

      await saveTeacherClassAssessment(input);

      const upsertArguments =
        mockTx.teacherClassAssessment.upsert.mock.calls[0][0];

      expect(upsertArguments.create.sourceTranscriptId).toBeNull();
      expect(upsertArguments.update.sourceTranscriptId).toBeNull();
    });


  });

  describe("student class assessment listing", () => {
    it("lists only completed individual bookings for a student owned by the authenticated teacher", async () => {
      mockPrisma.lessonBooking.findMany.mockResolvedValue([
        {
          id: "booking-1",
          lesson: {
            title: "Conversation",
            startsAt: new Date("2026-12-10T10:00:00Z"),
            endsAt: new Date("2026-12-10T11:00:00Z"),
          },
          assessment: {
            id: "assessment-1",
            publishedAt: null,
            updatedAt: new Date("2026-12-10T12:00:00Z"),
          },
        },
      ]);

      const result = await getStudentClassAssessments("student-1");

      expect(mockPrisma.student.findFirst).toHaveBeenCalledWith({
        where: { id: "student-1", teacherId: teacher.id },
        select: { id: true },
      });
      expect(mockPrisma.lessonBooking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            studentId: "student-1",
            status: "CONFIRMED",
            lesson: expect.objectContaining({
              teacherId: teacher.id,
              kind: "INDIVIDUAL",
            }),
          }),
        }),
      );
      expect(result).toHaveLength(1);
      expect(result?.[0].assessment?.publishedAt).toBeNull();
    });

    it("returns null when the student does not belong to the authenticated teacher", async () => {
      mockPrisma.student.findFirst.mockResolvedValue(null);

      await expect(getStudentClassAssessments("student-2")).resolves.toBeNull();
      expect(mockPrisma.lessonBooking.findMany).not.toHaveBeenCalled();
    });
  });

  describe("publishTeacherClassAssessment", () => {
    it("publishes a saved assessment for an eligible booking", async () => {
      const result = await publishTeacherClassAssessment("booking-1");

      expect(mockTx.teacherClassAssessment.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            lessonBookingId: "booking-1",
            teacherId: teacher.id,
            lessonBooking: expect.objectContaining({
              status: "CONFIRMED",
            }),
          }),
        }),
      );
      expect(mockTx.teacherClassAssessment.update).toHaveBeenCalledWith({
        where: { id: "assessment-1" },
        data: { publishedAt: expect.any(Date) },
        select: { id: true, publishedAt: true },
      });
      expect(result.id).toBe("assessment-1");
    });

    it("does not publish an empty assessment", async () => {
      mockTx.teacherClassAssessment.findFirst.mockResolvedValue({
        id: "assessment-1",
        observations: null,
        strengths: " ",
        areasForImprovement: null,
        pronunciationNotes: null,
        nextSteps: null,
      });

      await expect(
        publishTeacherClassAssessment("booking-1"),
      ).rejects.toThrow("Add assessment feedback before publishing.");
      expect(mockTx.teacherClassAssessment.update).not.toHaveBeenCalled();
    });

    it("rejects assessments that are not owned or eligible", async () => {
      mockTx.teacherClassAssessment.findFirst.mockResolvedValue(null);

      await expect(
        publishTeacherClassAssessment("booking-1"),
      ).rejects.toThrow("Assessment not found or not eligible for publication.");
      expect(mockTx.teacherClassAssessment.update).not.toHaveBeenCalled();
    });
  });
});

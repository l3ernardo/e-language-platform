import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createContentTestDatabase } from "../helpers/content-test-database";

const context = vi.hoisted(() => ({
  teacherId: "",
  studentId: "",
  database: null as unknown as PrismaClient,
}));
vi.mock("@/lib/prisma", () => ({ get prisma() { return context.database; } }));
vi.mock("@/lib/students/require-teacher", () => ({ requireTeacher: async () => ({ id: context.teacherId, role: "TEACHER" }) }));
vi.mock("@/lib/students/student-workspace", () => ({
  requireStudentWorkspaceAccess: async () => ({
    user: { id: "test-student-user", role: "STUDENT" },
    student: { id: context.studentId, teacherId: context.teacherId },
  }),
}));
import { reviewLessonAbsence } from "@/lib/booking/booking-service";
import { updateLessonAttendance } from "@/lib/booking/attendance-service";
import { getStudentLessonDetails } from "@/lib/booking/student-lesson-queries";

config({ path: ".env.test.local", override: false });
const enabled = process.env.RUN_CONTENT_DB_TESTS === "true";
const teacherId = `absence-review-teacher-${randomUUID()}`;
const studentId = `absence-review-student-${randomUUID()}`;
let db: PrismaClient;
let bookingId: string;

describe.skipIf(!enabled)("Absence review PostgreSQL persistence", () => {
  beforeAll(async () => {
    db = createContentTestDatabase();
    context.database = db;
    context.teacherId = teacherId;
    context.studentId = studentId;
    await db.$connect();
    await db.user.create({ data: {
      id: teacherId, email: `${teacherId}@example.invalid`, name: "Absence review teacher", role: "TEACHER",
    } });
    await db.student.create({ data: { id: studentId, name: "Absence review student", teacherId } });
    const lesson = await db.lesson.create({ data: {
      teacherId, title: "Absence review test", kind: "INDIVIDUAL", status: "PUBLISHED",
      startsAt: new Date("2027-02-11T22:00:00Z"), endsAt: new Date("2027-02-11T23:00:00Z"), timeZone: "UTC",
    } });
    const booking = await db.lessonBooking.create({ data: {
      lessonId: lesson.id, studentId, status: "CONFIRMED", attendanceStatus: "MISSED",
      absenceNotifiedAt: new Date("2027-02-11T18:00:00Z"),
    } });
    bookingId = booking.id;
  });

  afterAll(async () => {
    if (!db) return;
    try {
      await db.$transaction([
        db.lessonAbsenceReview.deleteMany({ where: { reviewedById: teacherId } }),
        db.lessonBooking.deleteMany({ where: { studentId } }),
        db.lesson.deleteMany({ where: { teacherId } }),
        db.student.deleteMany({ where: { id: studentId } }),
        db.user.deleteMany({ where: { id: teacherId } }),
      ]);
    } finally { await db.$disconnect(); }
  });

  it("does not automatically account for a reported or previously missed class", async () => {
    const booking = await db.lessonBooking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(booking).toMatchObject({ attendanceStatus: "MISSED", classAccountingStatus: "NOT_DECIDED", absenceReviewVersion: 0 });
  });

  it("accepts all independent decisions and keeps each review revision unique", async () => {
    const decisions = [
      { attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED" },
      { attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "USED" },
      { attendanceStatus: "MISSED", classAccountingStatus: "NOT_USED" },
      { attendanceStatus: "MISSED", classAccountingStatus: "USED" },
    ] as const;
    for (const [index, decision] of decisions.entries()) {
      await db.lessonAbsenceReview.create({ data: {
        lessonBookingId: bookingId, reviewedById: teacherId, revision: index + 1, ...decision,
      } });
    }
    const history = await db.lessonAbsenceReview.findMany({ where: { lessonBookingId: bookingId }, orderBy: { revision: "asc" } });
    expect(history.map(({ attendanceStatus, classAccountingStatus }) => ({ attendanceStatus, classAccountingStatus }))).toEqual(decisions);
    await expect(db.lessonAbsenceReview.create({ data: {
      lessonBookingId: bookingId, reviewedById: teacherId, revision: 1, ...decisions[0],
    } })).rejects.toThrow();
  });

  it("rejects invalid snapshot states and nonpositive review revisions at the database boundary", async () => {
    const base = { lessonBookingId: bookingId, reviewedById: teacherId, revision: 5, attendanceStatus: "MISSED" as const, classAccountingStatus: "USED" as const };
    await expect(db.lessonAbsenceReview.create({ data: { ...base, revision: 0 } })).rejects.toThrow();
    await expect(db.lessonAbsenceReview.create({ data: { ...base, attendanceStatus: "ATTENDED" } })).rejects.toThrow();
    await expect(db.lessonAbsenceReview.create({ data: { ...base, classAccountingStatus: "NOT_DECIDED" } })).rejects.toThrow();
    await expect(db.lessonBooking.update({ where: { id: bookingId }, data: { absenceReviewVersion: -1 } })).rejects.toThrow();
  });

  it("serializes competing reviews, preserves corrections, and blocks ordinary attendance changes", async () => {
    const now = Date.now();
    const lesson = await db.lesson.create({ data: {
      teacherId, title: "Concurrent review test", kind: "INDIVIDUAL", status: "PUBLISHED",
      startsAt: new Date(now - 2 * 60 * 60_000), endsAt: new Date(now - 60 * 60_000), timeZone: "UTC",
    } });
    const booking = await db.lessonBooking.create({ data: {
      lessonId: lesson.id, studentId, status: "CONFIRMED",
      absenceNotifiedAt: new Date(now - 3 * 60 * 60_000),
    } });
    expect((await getStudentLessonDetails(lesson.id))?.booking).toMatchObject({ absenceReviewStatus: "UNDER_REVIEW", absenceReviewOutcome: null });
    const first = { bookingId: booking.id, expectedVersion: 0, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED", studentMessage: "First possible decision" };
    const second = { ...first, classAccountingStatus: "USED", studentMessage: "Second possible decision" };
    const results = await Promise.all([reviewLessonAbsence(first), reviewLessonAbsence(second)]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results.filter(result => !result.success)).toEqual([expect.objectContaining({ reason: "STALE_REVISION" })]);
    const winner = results[0].success ? first : second;
    const loser = results[0].success ? second : first;
    expect(await reviewLessonAbsence(winner)).toMatchObject({ success: true, data: { revision: 1 } });
    expect((await getStudentLessonDetails(lesson.id))?.booking?.absenceReviewOutcome).toEqual({
      attendanceStatus: winner.attendanceStatus, classAccountingStatus: winner.classAccountingStatus, studentMessage: winner.studentMessage,
    });
    const correction = await reviewLessonAbsence({ ...loser, expectedVersion: 1 });
    expect(correction).toMatchObject({ success: true, data: { revision: 2, classAccountingStatus: loser.classAccountingStatus } });
    const studentView = await getStudentLessonDetails(lesson.id);
    expect(studentView?.booking?.absenceReviewOutcome).toEqual({
      attendanceStatus: loser.attendanceStatus, classAccountingStatus: loser.classAccountingStatus, studentMessage: loser.studentMessage,
    });
    expect(JSON.stringify(studentView)).not.toContain(winner.studentMessage);
    expect(studentView?.booking).not.toHaveProperty("absenceReviews");
    try {
      context.studentId = randomUUID();
      expect(await getStudentLessonDetails(lesson.id)).toBeNull();
    } finally {
      context.studentId = studentId;
    }
    expect(await updateLessonAttendance({ bookingId: booking.id, status: "ATTENDED" })).toMatchObject({ success: false });
    const persisted = await db.lessonBooking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(persisted).toMatchObject({ absenceReviewVersion: 2, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: loser.classAccountingStatus });
    const history = await db.lessonAbsenceReview.findMany({
      where: { lessonBookingId: booking.id }, orderBy: { revision: "asc" },
    });
    expect(history).toMatchObject([
      { revision: 1, reviewedById: teacherId, classAccountingStatus: winner.classAccountingStatus },
      { revision: 2, reviewedById: teacherId, classAccountingStatus: loser.classAccountingStatus },
    ]);
  });

});

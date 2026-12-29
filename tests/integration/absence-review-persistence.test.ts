import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createContentTestDatabase } from "../helpers/content-test-database";

config({ path: ".env.test.local", override: false });
const enabled = process.env.RUN_CONTENT_DB_TESTS === "true";
const teacherId = `absence-review-teacher-${randomUUID()}`;
const studentId = `absence-review-student-${randomUUID()}`;
let db: PrismaClient;
let bookingId: string;

describe.skipIf(!enabled)("Absence review PostgreSQL persistence", () => {
  beforeAll(async () => {
    db = createContentTestDatabase();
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
});

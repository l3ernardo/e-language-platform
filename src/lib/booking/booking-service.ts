import type { Prisma } from "@/generated/prisma/client";
import { Temporal } from "temporal-polyfill";
import type {
  LessonBookingStatus,
  LessonKind,
  LessonStatus,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { requireTeacher } from "@/lib/students/require-teacher";
import {
  canTransitionBookingStatus,
  canTransitionLessonStatus,
  hasRemainingCapacity,
  isIntervalWithinAvailability,
  getLocalAvailabilityDate,
  type BookingActor,
  type InstantInterval,
} from "@/lib/booking/booking-domain";
import {
  assignLessonStudentsSchema,
  bookingIdInputSchema,
  notifyStudentAbsenceSchema,
  declineLessonBookingSchema,
  createLessonSchema,
  createConfirmedLessonSchema,
  lessonIdInputSchema,
  studentBookingSlotSchema,
  lessonRevisionSchema,
} from "@/lib/validations/booking.schema";
import { absenceReviewInputSchema } from "@/lib/validations/absence-review.schema";
import { isAbsenceReviewEligible } from "@/lib/booking/absence-review-policy";
import { canonicalizeIanaTimeZone } from "@/lib/scheduling/availability-domain";
import { expirePendingBookingRequestsInTransaction } from "@/lib/booking/booking-expiry";
import { BOOKING_POLICY, STUDENT_CANCELLATION_NOTICE_MS, isBookingConfirmationExpired } from "@/lib/booking/booking-policy";



type Transaction = Prisma.TransactionClient;

type BookingFailureReason =
  | "VALIDATION"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "NOT_AVAILABLE"
  | "FULL"
  | "TIME_ZONE_REQUIRED"
  | "DURATION_NOT_CONFIGURED"
  | "STALE_REVISION"
  | "INVALID_TRANSITION"
  | "ALREADY_EXISTS";

export type BookingResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      reason: BookingFailureReason;
      message: string;
    };

type LockedUser = {
  id: string;
  role: string;
  banned: boolean | null;
  banExpires: Date | null;
};

type LockedStudent = {
  id: string;
  teacherId: string | null;
  userId: string | null;
  status: string;
};

type LockedLesson = {
  id: string;
  teacherId: string;
  kind: LessonKind;
  status: LessonStatus;
  capacity: number;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  createdFromStudentBooking?: boolean;
  revision: number;
};

type LockedBooking = {
  id: string;
  lessonId: string;
  studentId: string;
  status: LessonBookingStatus;
};

class BookingOperationError extends Error {
  constructor(
    readonly reason: BookingFailureReason,
    message: string,
  ) {
    super(message);
  }
}

function reject(
  reason: BookingFailureReason,
  message: string,
): never {
  throw new BookingOperationError(reason, message);
}

async function runBookingOperation<T>(
  operation: () => Promise<T>,
): Promise<BookingResult<T>> {
  try {
    return { success: true, data: await operation() };
  } catch (error) {
    if (error instanceof BookingOperationError) {
      return {
        success: false,
        reason: error.reason,
        message: error.message,
      };
    }

    throw error;
  }
}

function validationFailure<T>(): BookingResult<T> {
  return {
    success: false,
    reason: "VALIDATION",
    message: "Review the lesson or booking details and try again.",
  };
}

function isSuspended(user: {
  banned: boolean | null;
  banExpires: Date | null;
}): boolean {
  return (
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= new Date())
  );
}

// Mutations lock teacher, student account/profile, lesson, then booking rows.
async function lockUser(
  transaction: Transaction,
  userId: string,
): Promise<LockedUser | null> {
  const users = await transaction.$queryRaw<LockedUser[]>`
    SELECT "id", "role", "banned", "banExpires"
    FROM "user"
    WHERE "id" = ${userId}
    FOR UPDATE
  `;

  return users[0] ?? null;
}

async function lockTeacher(
  transaction: Transaction,
  teacherId: string,
): Promise<void> {
  const teacher = await lockUser(transaction, teacherId);

  if (
    !teacher ||
    teacher.role !== "TEACHER" ||
    isSuspended(teacher)
  ) {
    reject("FORBIDDEN", "Teacher access is no longer active.");
  }
}

async function lockStudent(
  transaction: Transaction,
  studentId: string,
  teacherId: string,
  options: {
    authenticatedUserId?: string;
    requireActive: boolean;
  },
): Promise<LockedStudent> {
  const reference = await transaction.student.findUnique({
    where: { id: studentId },
    select: { userId: true },
  });

  if (
    !reference ||
    (options.authenticatedUserId &&
      reference.userId !== options.authenticatedUserId)
  ) {
    reject("FORBIDDEN", "Student access is not authorized.");
  }

  const user = reference.userId
    ? await lockUser(transaction, reference.userId)
    : null;
  const students = await transaction.$queryRaw<LockedStudent[]>`
    SELECT "id", "teacherId", "userId", "status"
    FROM "Student"
    WHERE "id" = ${studentId}
    FOR UPDATE
  `;
  const student = students[0];

  if (
    !student ||
    student.teacherId !== teacherId ||
    student.userId !== reference.userId
  ) {
    reject("FORBIDDEN", "Student is not assigned to this teacher.");
  }

  if (options.authenticatedUserId) {
    if (
      !user ||
      user.id !== options.authenticatedUserId ||
      user.role !== "STUDENT" ||
      isSuspended(user) ||
      student.status !== "ACTIVE"
    ) {
      reject("FORBIDDEN", "Student access is no longer active.");
    }
  } else if (
    options.requireActive &&
    (!user || user.role !== "STUDENT" || isSuspended(user) ||
      student.status !== "ACTIVE")
  ) {
    reject("FORBIDDEN", "Student access is no longer active.");
  }

  return student;
}

async function lockLesson(
  transaction: Transaction,
  lessonId: string,
  teacherId: string,
): Promise<LockedLesson> {
  const lessons = await transaction.$queryRaw<LockedLesson[]>`
    SELECT
      "id", "teacherId", "kind", "status", "capacity",
      "startsAt", "endsAt", "timeZone", "createdFromStudentBooking", "revision"
    FROM "Lesson"
    WHERE "id" = ${lessonId} AND "teacherId" = ${teacherId}
    FOR UPDATE
  `;
  const lesson = lessons[0];

  if (!lesson) {
    reject("NOT_FOUND", "Lesson not found.");
  }

  return lesson;
}

async function lockBooking(
  transaction: Transaction,
  bookingId: string,
  lessonId: string,
  studentId: string,
): Promise<LockedBooking> {
  const bookings = await transaction.$queryRaw<LockedBooking[]>`
    SELECT "id", "lessonId", "studentId", "status"
    FROM "LessonBooking"
    WHERE "id" = ${bookingId}
      AND "lessonId" = ${lessonId}
      AND "studentId" = ${studentId}
    FOR UPDATE
  `;
  const booking = bookings[0];

  if (!booking) {
    reject("NOT_FOUND", "Booking not found.");
  }

  return booking;
}

function assertFutureLesson(lesson: InstantInterval): void {
  if (lesson.start <= new Date()) {
    reject("INVALID_TRANSITION", "The lesson has already started.");
  }
}

function toDatabaseDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function getTeacherAvailability(
  transaction: Transaction,
  teacherId: string,
  interval: InstantInterval,
) {
  const preferences = await transaction.teacherSchedulingPreferences.findUnique({
    where: { teacherId },
    select: {
      id: true,
      timeZone: true,
      weeklyIntervals: {
        select: {
          dayOfWeek: true,
          startMinute: true,
          endMinute: true,
        },
      },
    },
  });

  if (!preferences?.timeZone) {
    reject("TIME_ZONE_REQUIRED", "Configure a time zone and availability first.");
  }

  const localDate = getLocalAvailabilityDate(
    interval.start,
    preferences.timeZone,
  );

  if (!localDate) {
    throw new Error("Stored scheduling time zone is invalid.");
  }

  const dateOverride = await transaction.availabilityDateOverride.findUnique({
    where: {
      preferencesId_date: {
        preferencesId: preferences.id,
        date: toDatabaseDate(localDate),
      },
    },
    select: {
      date: true,
      intervals: {
        select: { startMinute: true, endMinute: true },
      },
    },
  });
  const canonicalTimeZone = canonicalizeIanaTimeZone(preferences.timeZone);

  if (!canonicalTimeZone) {
    throw new Error("Stored scheduling time zone is invalid.");
  }

  return {
    timeZone: canonicalTimeZone,
    weeklyIntervals: preferences.weeklyIntervals,
    dateOverrides: dateOverride
      ? [
          {
            date: toDateString(dateOverride.date),
            intervals: dateOverride.intervals,
          },
        ]
      : [],
  };
}

async function assertLessonAvailable(
  transaction: Transaction,
  teacherId: string,
  lesson: LockedLesson,
): Promise<void> {
  const availability = await getTeacherAvailability(
    transaction,
    teacherId,
    { start: lesson.startsAt, end: lesson.endsAt },
  );
  const withinAvailability = isIntervalWithinAvailability({
    interval: { start: lesson.startsAt, end: lesson.endsAt },
    ...availability,
  });

  if (!withinAvailability) {
    reject("NOT_AVAILABLE", "The lesson is outside configured availability.");
  }

  const bufferedStart = new Date(lesson.startsAt.getTime() - BOOKING_POLICY.current.conflictBufferMinutes * 60_000);
  const bufferedEnd = new Date(lesson.endsAt.getTime() + BOOKING_POLICY.current.conflictBufferMinutes * 60_000);
  const conflictingLesson = await transaction.lesson.findFirst({
    where: {
      teacherId,
      id: { not: lesson.id },
      status: { in: ["PUBLISHED", "COMPLETED"] },
      startsAt: { lt: bufferedEnd },
      endsAt: { gt: bufferedStart },
    },
    select: { id: true },
  });

  if (conflictingLesson) {
    reject("CONFLICT", "The teacher already has a lesson at that time.");
  }
}

async function assertStudentHasNoConflict(
  transaction: Transaction,
  studentId: string,
  lesson: LockedLesson,
): Promise<void> {
  const bufferedStart = new Date(lesson.startsAt.getTime() - BOOKING_POLICY.current.conflictBufferMinutes * 60_000);
  const bufferedEnd = new Date(lesson.endsAt.getTime() + BOOKING_POLICY.current.conflictBufferMinutes * 60_000);
  const conflictingBooking = await transaction.lessonBooking.findFirst({
    where: {
      studentId,
      status: "CONFIRMED",
      lesson: {
        is: {
          id: { not: lesson.id },
          status: { in: ["PUBLISHED", "COMPLETED"] },
          startsAt: { lt: bufferedEnd },
          endsAt: { gt: bufferedStart },
        },
      },
    },
    select: { id: true },
  });

  if (conflictingBooking) {
    reject("CONFLICT", "The student already has a lesson at that time.");
  }
}

async function getBookingReference(bookingId: string) {
  return prisma.lessonBooking.findUnique({
    where: { id: bookingId },
    select: {
      lessonId: true,
      studentId: true,
      lesson: { select: { teacherId: true } },
    },
  });
}

export async function createConfirmedLesson(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; revision: number; bookingIds: string[] }>> {
  const teacher = await requireTeacher();
  const parsed = createConfirmedLessonSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  const { title, kind, capacity, startsAt, durationMinutes, studentIds, meetingUrl } = parsed.data;
  const sortedStudentIds = [...studentIds].sort();

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);

      const preferences = await transaction.teacherSchedulingPreferences.findUnique({
        where: { teacherId: teacher.id },
        select: { timeZone: true },
      });
      if (!preferences?.timeZone) {
        reject("TIME_ZONE_REQUIRED", "Configure a time zone first.");
      }

      const timeZone = canonicalizeIanaTimeZone(preferences.timeZone);
      if (!timeZone) {
        throw new Error("Stored scheduling time zone is invalid.");
      }

      const start = startsAt;
      const end = new Date(start.getTime() + durationMinutes * 60_000);
      const now = new Date();
      if (start.getTime() < now.getTime() + 30 * 60_000) {
        reject("INVALID_TRANSITION", "Book a lesson at least 30 minutes in advance.");
      }

      // Validate the selected wall-clock slot in the teacher's configured timezone.
      const localStart = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        minute: "2-digit",
      }).format(start);
      const minute = Number(localStart);
      if (!Number.isInteger(minute) || minute % 10 !== 0) {
        reject("VALIDATION", "Lesson start times must use 10-minute increments.");
      }

      for (const studentId of sortedStudentIds) {
        await lockStudent(transaction, studentId, teacher.id, { requireActive: true });
      }

      const lesson = await transaction.lesson.create({
        data: {
          teacherId: teacher.id,
          title,
          kind,
          capacity,
          startsAt: start,
          endsAt: end,
          timeZone,
          status: "DRAFT",
        },
        select: {
          id: true,
          teacherId: true,
          kind: true,
          status: true,
          capacity: true,
          startsAt: true,
          endsAt: true,
          timeZone: true,
          revision: true,
        },
      });

      await assertLessonAvailable(transaction, teacher.id, lesson);

      for (const studentId of sortedStudentIds) {
        await assertStudentHasNoConflict(transaction, studentId, lesson);
        const existing = await transaction.lessonBooking.findUnique({
          where: { lessonId_studentId: { lessonId: lesson.id, studentId } },
          select: { id: true },
        });
        if (existing) {
          reject("ALREADY_EXISTS", "A booking already exists for a selected student.");
        }
      }

      await transaction.lessonMeeting.create({
        data: {
          lessonId: lesson.id,
          meetingUrl,
        },
      });

      const bookingIds: string[] = [];
      for (const studentId of sortedStudentIds) {
        const booking = await transaction.lessonBooking.create({
          data: {
            lessonId: lesson.id,
            studentId,
            status: "CONFIRMED",
            confirmedAt: now,
          },
          select: { id: true },
        });
        bookingIds.push(booking.id);
      }

      const updated = await transaction.lesson.updateMany({
        where: { id: lesson.id, teacherId: teacher.id, status: "DRAFT", revision: lesson.revision },
        data: { status: "PUBLISHED", revision: { increment: 1 } },
      });
      if (updated.count !== 1) {
        reject("CONFLICT", "The lesson could not be confirmed. Try again.");
      }

      return { lessonId: lesson.id, revision: lesson.revision + 1, bookingIds };
    }, { isolationLevel: "Serializable" }),
  );
}

export async function createLesson(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; revision: number }>> {
  const teacher = await requireTeacher();
  const parsed = createLessonSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);
      const preferences =
        await transaction.teacherSchedulingPreferences.findUnique({
          where: { teacherId: teacher.id },
          select: { timeZone: true },
        });

      if (!preferences?.timeZone) {
        reject("TIME_ZONE_REQUIRED", "Configure a time zone first.");
      }

      const timeZone = canonicalizeIanaTimeZone(preferences.timeZone);

      if (!timeZone) {
        throw new Error("Stored scheduling time zone is invalid.");
      }

      const lesson = await transaction.lesson.create({
        data: {
          teacherId: teacher.id,
          title: parsed.data.title,
          kind: parsed.data.kind,
          capacity: parsed.data.capacity,
          startsAt: parsed.data.startsAt,
          endsAt: parsed.data.endsAt,
          timeZone,
          status: "DRAFT",
        },
        select: { id: true, revision: true },
      });

      return { lessonId: lesson.id, revision: lesson.revision };
    }),
  );
}

export async function publishLesson(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; revision: number }>> {
  const teacher = await requireTeacher();
  const parsed = lessonRevisionSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);
      const lesson = await lockLesson(
        transaction,
        parsed.data.lessonId,
        teacher.id,
      );

      if (lesson.revision !== parsed.data.revision) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      if (!canTransitionLessonStatus(lesson.status, "PUBLISHED")) {
        reject("INVALID_TRANSITION", "This lesson cannot be published.");
      }

      assertFutureLesson({ start: lesson.startsAt, end: lesson.endsAt });
      await assertLessonAvailable(transaction, teacher.id, lesson);

      const updated = await transaction.lesson.updateMany({
        where: {
          id: lesson.id,
          teacherId: teacher.id,
          status: lesson.status,
          revision: lesson.revision,
        },
        data: {
          status: "PUBLISHED",
          revision: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      return { lessonId: lesson.id, revision: lesson.revision + 1 };
    }),
  );
}

export async function requestLessonBooking(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; status: "REQUESTED" }>> {
  const { user, student } = await requireStudentWorkspaceAccess();
  const parsed = lessonIdInputSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  const reference = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    select: { teacherId: true },
  });

  if (!reference) {
    return {
      success: false,
      reason: "NOT_FOUND",
      message: "Lesson not found.",
    };
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, reference.teacherId);
      await lockStudent(
        transaction,
        student.id,
        reference.teacherId,
        {
          authenticatedUserId: user.id,
          requireActive: true,
        },
      );
      const lesson = await lockLesson(
        transaction,
        parsed.data.lessonId,
        reference.teacherId,
      );

      if (lesson.status !== "PUBLISHED") {
        reject("INVALID_TRANSITION", "This lesson is not open for booking.");
      }
      if (lesson.kind !== "INDIVIDUAL") {
        reject("INVALID_TRANSITION", "Only individual lessons are available for student booking in this release.");
      }

      assertFutureLesson({ start: lesson.startsAt, end: lesson.endsAt });
      if (lesson.startsAt.getTime() < Date.now() + BOOKING_POLICY.current.minimumBookingNoticeHours * 60 * 60_000) {
        reject(
          "INVALID_TRANSITION",
          "Student booking requests must be made at least 24 hours before the lesson.",
        );
      }
      await assertLessonAvailable(
        transaction,
        reference.teacherId,
        lesson,
      );
      await assertStudentHasNoConflict(transaction, student.id, lesson);

      const existing = await transaction.lessonBooking.findUnique({
        where: {
          lessonId_studentId: {
            lessonId: lesson.id,
            studentId: student.id,
          },
        },
        select: { id: true },
      });

      if (existing) {
        reject("ALREADY_EXISTS", "A booking request already exists.");
      }

      const booking = await transaction.lessonBooking.create({
        data: {
          lessonId: lesson.id,
          studentId: student.id,
          status: "REQUESTED",
          requestedAt: new Date(),
        },
        select: { id: true },
      });

      return { bookingId: booking.id, status: "REQUESTED" as const };
    }),
  );
}

export async function requestStudentBookingSlot(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; bookingId: string; status: "REQUESTED" }>> {
  const { user, student } = await requireStudentWorkspaceAccess();
  const parsed = studentBookingSlotSchema.safeParse(input);

  if (!parsed.success) return validationFailure();
  if (!student.teacherId) {
    return { success: false, reason: "FORBIDDEN", message: "You do not have an assigned teacher." };
  }

  const teacherId = student.teacherId;
  return runBookingOperation(() => prisma.$transaction(async (transaction) => {
    await lockTeacher(transaction, teacherId);
    await lockStudent(transaction, student.id, teacherId, {
      authenticatedUserId: user.id,
      requireActive: true,
    });

    const preferences = await transaction.teacherSchedulingPreferences.findUnique({
      where: { teacherId },
      select: { timeZone: true, individualLessonDurationMinutes: true },
    });
    if (!preferences?.timeZone) {
      reject("TIME_ZONE_REQUIRED", "Your teacher has not configured scheduling availability yet.");
    }
    if (![30, 45, 60].includes(preferences.individualLessonDurationMinutes ?? 0)) {
      reject("DURATION_NOT_CONFIGURED", "Your teacher has not configured an individual lesson duration yet.");
    }

    const timeZone = canonicalizeIanaTimeZone(preferences.timeZone);
    if (!timeZone) throw new Error("Stored scheduling time zone is invalid.");
    const startsAt = parsed.data.startsAt;
    const now = new Date();
    const durationMinutes = preferences.individualLessonDurationMinutes as 30 | 45 | 60;
    const localStart = Temporal.Instant.from(startsAt.toISOString()).toZonedDateTimeISO(timeZone);
    const today = Temporal.Now.plainDateISO(timeZone);
    const lastBookableDate = today.add({ days: BOOKING_POLICY.proposed.bookingHorizonDays });

    if (startsAt.getTime() < now.getTime() + BOOKING_POLICY.current.minimumBookingNoticeHours * 60 * 60_000) {
      reject("INVALID_TRANSITION", "Student booking requests must be made at least 24 hours in advance.");
    }
    if (Temporal.PlainDate.compare(localStart.toPlainDate(), lastBookableDate) > 0) {
      reject("INVALID_TRANSITION", "Bookings are available up to 30 days in advance.");
    }
    if (localStart.minute % BOOKING_POLICY.proposed.slotIncrementMinutes !== 0 || localStart.second !== 0 || localStart.millisecond !== 0) {
      reject("VALIDATION", "Choose a start time on a 15-minute interval.");
    }

    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
    if ((parsed.data.expectedTeacherId && parsed.data.expectedTeacherId !== teacherId) ||
        (parsed.data.expectedEndsAt && parsed.data.expectedEndsAt.getTime() !== endsAt.getTime())) {
      reject("CONFLICT", "Your teacher or class duration has changed. Please choose an available time again.");
    }
    const lesson = await transaction.lesson.create({
      data: {
        teacherId,
        title: "Individual lesson",
        kind: "INDIVIDUAL",
        capacity: 1,
        startsAt,
        endsAt,
        timeZone,
        createdFromStudentBooking: true,
        status: "DRAFT",
      },
      select: {
        id: true, teacherId: true, kind: true, status: true, capacity: true,
        startsAt: true, endsAt: true, timeZone: true, createdFromStudentBooking: true, revision: true,
      },
    });

    await assertLessonAvailable(transaction, teacherId, lesson);
    await assertStudentHasNoConflict(transaction, student.id, lesson);

    const booking = await transaction.lessonBooking.create({
      data: {
        lessonId: lesson.id,
        studentId: student.id,
        status: "REQUESTED",
        requestedAt: now,
      },
      select: { id: true },
    });

    const published = await transaction.lesson.updateMany({
      where: { id: lesson.id, teacherId, status: "DRAFT", revision: lesson.revision },
      data: { status: "PUBLISHED", revision: { increment: 1 } },
    });
    if (published.count !== 1) reject("CONFLICT", "The booking could not be submitted. Choose another time.");

    return { lessonId: lesson.id, bookingId: booking.id, status: "REQUESTED" as const };
  }, { isolationLevel: "Serializable" }));
}

export async function confirmLessonBooking(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; status: "CONFIRMED" }>> {
  const teacher = await requireTeacher();
  const parsed = bookingIdInputSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  const reference = await getBookingReference(parsed.data.bookingId);

  if (!reference) {
    return {
      success: false,
      reason: "NOT_FOUND",
      message: "Booking not found.",
    };
  }

  if (reference.lesson.teacherId !== teacher.id) {
    return {
      success: false,
      reason: "FORBIDDEN",
      message: "This booking is not owned by your teacher account.",
    };
  }

  const result = await runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);
      await lockStudent(
        transaction,
        reference.studentId,
        teacher.id,
        { requireActive: true },
      );
      const lesson = await lockLesson(
        transaction,
        reference.lessonId,
        teacher.id,
      );
      const booking = await lockBooking(
        transaction,
        parsed.data.bookingId,
        lesson.id,
        reference.studentId,
      );

      if (booking.status !== "REQUESTED") {
        reject("INVALID_TRANSITION", "This booking request is no longer pending.");
      }

      if (
        !canTransitionBookingStatus(
          booking.status,
          "CONFIRMED",
          "TEACHER",
        )
      ) {
        reject("INVALID_TRANSITION", "This booking cannot be confirmed.");
      }

      if (lesson.status !== "PUBLISHED") {
        reject("INVALID_TRANSITION", "This lesson is not open for booking.");
      }

      const expireIfDue = async () => {
        const now = new Date();
        if (!isBookingConfirmationExpired(lesson.startsAt, now)) return false;
        await expirePendingBookingRequestsInTransaction(transaction, teacher.id, now);
        return true;
      };
      if (await expireIfDue()) return { expired: true } as const;

      assertFutureLesson({ start: lesson.startsAt, end: lesson.endsAt });
      await assertLessonAvailable(transaction, teacher.id, lesson);
      await assertStudentHasNoConflict(
        transaction,
        reference.studentId,
        lesson,
      );

      const confirmedBookings = await transaction.lessonBooking.count({
        where: { lessonId: lesson.id, status: "CONFIRMED" },
      });

      if (
        !hasRemainingCapacity(
          lesson.kind,
          lesson.capacity,
          confirmedBookings,
        )
      ) {
        reject("FULL", "No confirmed booking capacity remains.");
      }

      const confirmedAt = new Date();
      if (isBookingConfirmationExpired(lesson.startsAt, confirmedAt)) {
        await expirePendingBookingRequestsInTransaction(transaction, teacher.id, confirmedAt);
        return { expired: true } as const;
      }
      const updated = await transaction.lessonBooking.updateMany({
        where: {
          id: booking.id,
          lessonId: lesson.id,
          studentId: reference.studentId,
          status: "REQUESTED",
        },
        data: {
          status: "CONFIRMED",
          confirmedAt,
        },
      });

      if (updated.count !== 1) {
        reject("CONFLICT", "The booking changed. Refresh and try again.");
      }

      return { bookingId: booking.id, status: "CONFIRMED" as const };
    }),
  );
  if (!result.success) return result;
  if ("expired" in result.data) return {
    success: false, reason: "INVALID_TRANSITION",
    message: "The confirmation deadline has passed. The booking request has expired.",
  };
  return { success: true, data: result.data };
}

async function changeBookingStatus<
  Status extends "DECLINED" | "CANCELLED",
>({
  bookingId,
  actor,
  targetStatus,
  teacherId,
  studentId,
  studentUserId,
  declineReason,
}: {
  bookingId: string;
  actor: BookingActor;
  targetStatus: Status;
  teacherId: string;
  studentId?: string;
  studentUserId?: string;
  declineReason?: string;
}): Promise<BookingResult<{ bookingId: string; status: Status }>> {
  const reference = await getBookingReference(bookingId);

  if (!reference) {
    return {
      success: false,
      reason: "NOT_FOUND",
      message: "Booking not found.",
    };
  }

  if (
    reference.lesson.teacherId !== teacherId ||
    (studentId && reference.studentId !== studentId)
  ) {
    return {
      success: false,
      reason: "FORBIDDEN",
      message: "This booking is not accessible to your account.",
    };
  }

  const result = await runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacherId);
      await lockStudent(
        transaction,
        reference.studentId,
        teacherId,
        {
          authenticatedUserId: studentUserId,
          requireActive: Boolean(studentUserId),
        },
      );
      const lesson = await lockLesson(
        transaction,
        reference.lessonId,
        teacherId,
      );
      const booking = await lockBooking(
        transaction,
        bookingId,
        lesson.id,
        reference.studentId,
      );

      const now = new Date();
      if (booking.status === "REQUESTED" && lesson.status === "PUBLISHED" && isBookingConfirmationExpired(lesson.startsAt, now)) {
        await expirePendingBookingRequestsInTransaction(transaction, teacherId, now);
        return { expired: true } as const;
      }

      if (!canTransitionBookingStatus(booking.status, targetStatus, actor)) {
        reject("INVALID_TRANSITION", "This booking cannot be changed.");
      }

      if (actor === "STUDENT" && targetStatus === "CANCELLED") {
        if (lesson.status !== "PUBLISHED") {
          reject(
            "INVALID_TRANSITION",
            "This lesson is no longer open for cancellation.",
          );
        }

        assertFutureLesson({
          start: lesson.startsAt,
          end: lesson.endsAt,
        });
        if (lesson.startsAt.getTime() - Date.now() < STUDENT_CANCELLATION_NOTICE_MS) {
          reject("INVALID_TRANSITION", "Bookings can only be cancelled at least 24 hours before the lesson. Please notify your teacher if you cannot attend.");
        }
      }

      const updated = await transaction.lessonBooking.updateMany({
        where: {
          id: booking.id,
          lessonId: lesson.id,
          studentId: reference.studentId,
          status: booking.status,
        },
        data:
          targetStatus === "DECLINED"
            ? { status: targetStatus, declinedAt: now, declineReason }
            : { status: targetStatus, cancelledAt: now, ...(actor === "STUDENT" ? { cancelledByStudent: true } : {}) },
      });

      if (updated.count !== 1) {
        reject("CONFLICT", "The booking changed. Refresh and try again.");
      }

      if (lesson.createdFromStudentBooking && lesson.status === "PUBLISHED" && lesson.startsAt > now) {
        const remainingBookings = await transaction.lessonBooking.count({
          where: {
            lessonId: lesson.id,
            status: { in: ["REQUESTED", "CONFIRMED"] },
          },
        });
        if (remainingBookings === 0) {
          const released = await transaction.lesson.updateMany({
            where: { id: lesson.id, teacherId, status: "PUBLISHED", revision: lesson.revision },
            data: { status: "CANCELLED", cancelledAt: now, revision: { increment: 1 } },
          });
          if (released.count !== 1) {
            reject("CONFLICT", "The booking slot could not be released. Refresh and try again.");
          }
        }
      }

      return { bookingId: booking.id, status: targetStatus };
    }),
  );
  if (!result.success) return result;
  if ("expired" in result.data) return {
    success: false, reason: "INVALID_TRANSITION",
    message: "The confirmation deadline has passed. The booking request has expired.",
  };
  return { success: true, data: result.data };
}

export async function declineLessonBooking(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; status: "DECLINED" }>> {
  const teacher = await requireTeacher();
  const parsed = declineLessonBookingSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return changeBookingStatus({
    bookingId: parsed.data.bookingId,
    actor: "TEACHER",
    targetStatus: "DECLINED",
    teacherId: teacher.id,
    declineReason: parsed.data.reason,
  });
}

export async function cancelBookingAsTeacher(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; status: "CANCELLED" }>> {
  const teacher = await requireTeacher();
  const parsed = bookingIdInputSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return changeBookingStatus({
    bookingId: parsed.data.bookingId,
    actor: "TEACHER",
    targetStatus: "CANCELLED",
    teacherId: teacher.id,
  });
}

export async function cancelBookingAsStudent(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; status: "CANCELLED" }>> {
  const { user, student } = await requireStudentWorkspaceAccess();
  const parsed = bookingIdInputSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  const reference = await getBookingReference(parsed.data.bookingId);

  if (!reference) {
    return {
      success: false,
      reason: "NOT_FOUND",
      message: "Booking not found.",
    };
  }

  return changeBookingStatus({
    bookingId: parsed.data.bookingId,
    actor: "STUDENT",
    targetStatus: "CANCELLED",
    teacherId: reference.lesson.teacherId,
    studentId: student.id,
    studentUserId: user.id,
  });
}

/** Finalize or correct an absence review, preserving every changed decision as a new snapshot. */
export async function reviewLessonAbsence(input: unknown) {
  const teacher = await requireTeacher();
  const parsed = absenceReviewInputSchema.safeParse(input);
  if (!parsed.success) return validationFailure<AbsenceReviewResult>();

  const decision = parsed.data;
  const reference = await getBookingReference(decision.bookingId);
  if (!reference || reference.lesson.teacherId !== teacher.id) {
    return { success: false, reason: "FORBIDDEN", message: "This booking is not accessible to your account." } as const;
  }

  return runBookingOperation<AbsenceReviewResult>(() =>
    prisma.$transaction(async (transaction) => {
      // Use the same lock order as booking changes, including teacher reassignment.
      await lockTeacher(transaction, teacher.id);
      await lockStudent(transaction, reference.studentId, teacher.id, { requireActive: false });
      const lesson = await lockLesson(transaction, reference.lessonId, teacher.id);
      const booking = await lockBooking(transaction, decision.bookingId, lesson.id, reference.studentId);
      const current = await transaction.lessonBooking.findUnique({
        where: { id: booking.id },
        select: { absenceNotifiedAt: true, absenceReviewVersion: true, attendanceStatus: true, classAccountingStatus: true },
      });
      const now = new Date();
      if (!current || !isAbsenceReviewEligible({ ...current, status: booking.status, lesson }, now)) {
        reject("INVALID_TRANSITION", "An absence review requires a reported, confirmed class that has ended.");
      }

      const version = current.absenceReviewVersion;
      if (version > 0) {
        const previous = await transaction.lessonAbsenceReview.findUnique({
          where: { lessonBookingId_revision: { lessonBookingId: booking.id, revision: version } },
        });
        if (!previous || previous.attendanceStatus !== current.attendanceStatus ||
          previous.classAccountingStatus !== current.classAccountingStatus) {
          reject("CONFLICT", "The review history is inconsistent. Refresh and contact support.");
        }

        // A repeated submission of the immediately preceding version, or a no-op
        // submission of the current version, must not append another snapshot.
        const sameDecision = previous.reviewedById === teacher.id &&
          previous.attendanceStatus === decision.attendanceStatus &&
          previous.classAccountingStatus === decision.classAccountingStatus &&
          previous.studentMessage === decision.studentMessage;
        if (sameDecision && (decision.expectedVersion === version || decision.expectedVersion === version - 1)) {
          return {
            bookingId: booking.id, lessonId: lesson.id, revision: version,
            attendanceStatus: decision.attendanceStatus, classAccountingStatus: decision.classAccountingStatus,
            reviewedAt: previous.reviewedAt.toISOString(),
          };
        }
      }

      if (decision.expectedVersion !== version) {
        reject("STALE_REVISION", "The absence review has changed. Refresh before submitting another decision.");
      }

      const revision = version + 1;
      const updated = await transaction.lessonBooking.updateMany({
        where: { id: booking.id, status: "CONFIRMED", absenceReviewVersion: version, absenceNotifiedAt: { not: null } },
        data: {
          attendanceStatus: decision.attendanceStatus,
          classAccountingStatus: decision.classAccountingStatus,
          absenceReviewVersion: revision,
        },
      });
      if (updated.count !== 1) reject("STALE_REVISION", "The absence review has changed. Refresh and try again.");

      // If the snapshot insert fails, the projection update rolls back as well.
      await transaction.lessonAbsenceReview.create({
        data: {
          lessonBookingId: booking.id, revision, reviewedById: teacher.id, reviewedAt: now,
          attendanceStatus: decision.attendanceStatus, classAccountingStatus: decision.classAccountingStatus,
          studentMessage: decision.studentMessage,
        },
      });
      return {
        bookingId: booking.id, lessonId: lesson.id, revision,
        attendanceStatus: decision.attendanceStatus, classAccountingStatus: decision.classAccountingStatus,
        reviewedAt: now.toISOString(),
      };
    }),
  );
}

type AbsenceReviewResult = {
  bookingId: string;
  lessonId: string;
  revision: number;
  attendanceStatus: "MISSED" | "EXCUSED_ABSENCE";
  classAccountingStatus: "USED" | "NOT_USED";
  reviewedAt: string;
};

export async function notifyAbsenceAsStudent(
  input: unknown,
): Promise<BookingResult<{ bookingId: string; absenceNotifiedAt: string }>> {
  const { user, student } = await requireStudentWorkspaceAccess();
  const parsed = notifyStudentAbsenceSchema.safeParse(input);
  if (!parsed.success) return validationFailure();

  const reference = await getBookingReference(parsed.data.bookingId);
  if (!reference || reference.studentId !== student.id) {
    return { success: false, reason: "FORBIDDEN", message: "This booking is not accessible to your account." };
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, reference.lesson.teacherId);
      await lockStudent(transaction, student.id, reference.lesson.teacherId, {
        authenticatedUserId: user.id,
        requireActive: true,
      });
      const lesson = await lockLesson(transaction, reference.lessonId, reference.lesson.teacherId);
      const booking = await lockBooking(transaction, parsed.data.bookingId, lesson.id, student.id);
      const now = new Date();

      if (booking.status !== "CONFIRMED" || lesson.status !== "PUBLISHED" || lesson.startsAt <= now) {
        reject("INVALID_TRANSITION", "Absence can only be reported for a confirmed upcoming class.");
      }
      if (lesson.startsAt.getTime() - now.getTime() >= STUDENT_CANCELLATION_NOTICE_MS) {
        reject("INVALID_TRANSITION", "You can cancel this booking while at least 24 hours remain before class.");
      }

      const existing = await transaction.lessonBooking.findUnique({
        where: { id: booking.id },
        select: { absenceNotifiedAt: true },
      });
      if (existing?.absenceNotifiedAt) {
        return { bookingId: booking.id, absenceNotifiedAt: existing.absenceNotifiedAt.toISOString() };
      }

      const updated = await transaction.lessonBooking.updateMany({
        where: { id: booking.id, studentId: student.id, status: "CONFIRMED", absenceNotifiedAt: null },
        data: { absenceNotifiedAt: now, absenceReason: parsed.data.reason, absenceDetails: parsed.data.details || null },
      });
      if (updated.count !== 1) {
        reject("CONFLICT", "Your booking changed. Refresh and try again.");
      }
      return { bookingId: booking.id, absenceNotifiedAt: now.toISOString() };
    }),
  );
}

export async function cancelLesson(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; revision: number }>> {
  const teacher = await requireTeacher();
  const parsed = lessonRevisionSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);
      const lesson = await lockLesson(
        transaction,
        parsed.data.lessonId,
        teacher.id,
      );

      if (lesson.revision !== parsed.data.revision) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      if (!canTransitionLessonStatus(lesson.status, "CANCELLED")) {
        reject("INVALID_TRANSITION", "This lesson cannot be cancelled.");
      }

      const now = new Date();
      await transaction.lessonBooking.updateMany({
        where: {
          lessonId: lesson.id,
          status: { in: ["REQUESTED", "CONFIRMED"] },
        },
        data: { status: "CANCELLED", cancelledAt: now },
      });

      const updated = await transaction.lesson.updateMany({
        where: {
          id: lesson.id,
          teacherId: teacher.id,
          status: lesson.status,
          revision: lesson.revision,
        },
        data: {
          status: "CANCELLED",
          cancelledAt: now,
          revision: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      return { lessonId: lesson.id, revision: lesson.revision + 1 };
    }),
  );
}

export async function completeLesson(
  input: unknown,
): Promise<BookingResult<{ lessonId: string; revision: number }>> {
  const teacher = await requireTeacher();
  const parsed = lessonRevisionSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      await lockTeacher(transaction, teacher.id);
      const lesson = await lockLesson(
        transaction,
        parsed.data.lessonId,
        teacher.id,
      );

      if (lesson.revision !== parsed.data.revision) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      if (
        !canTransitionLessonStatus(lesson.status, "COMPLETED") ||
        lesson.endsAt > new Date()
      ) {
        reject("INVALID_TRANSITION", "This lesson cannot be completed yet.");
      }

      const updated = await transaction.lesson.updateMany({
        where: {
          id: lesson.id,
          teacherId: teacher.id,
          status: lesson.status,
          revision: lesson.revision,
        },
        data: {
          status: "COMPLETED",
          revision: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        reject("STALE_REVISION", "The lesson changed. Refresh and try again.");
      }

      return { lessonId: lesson.id, revision: lesson.revision + 1 };
    }),
  );
}

export async function assignLessonStudents(
  input: unknown,
): Promise<
  BookingResult<{
    lessonId: string;
    revision: number;
    bookingIds: string[];
    confirmedCount: number;
  }>
> {
  const teacher = await requireTeacher();

  const parsed =
    assignLessonStudentsSchema.safeParse(input);

  if (!parsed.success) {
    return validationFailure();
  }

  const { lessonId, revision } = parsed.data;

  const studentIds = [...parsed.data.studentIds].sort();

  return runBookingOperation(() =>
    prisma.$transaction(async (transaction) => {
      // Lock the authenticated teacher first.
      await lockTeacher(transaction, teacher.id);

      // Lock selected students in deterministic order.
      for (const studentId of studentIds) {
        await lockStudent(
          transaction,
          studentId,
          teacher.id,
          { requireActive: true },
        );
      }

      // Lock the teacher-owned lesson.
      const lesson = await lockLesson(
        transaction,
        lessonId,
        teacher.id,
      );

      if (lesson.revision !== revision) {
        reject(
          "STALE_REVISION",
          "The lesson changed. Refresh and try again.",
        );
      }

      if (lesson.status !== "PUBLISHED") {
        reject(
          "INVALID_TRANSITION",
          "Students can only be assigned to published lessons.",
        );
      }

      assertFutureLesson({
        start: lesson.startsAt,
        end: lesson.endsAt,
      });
      if (lesson.startsAt.getTime() < Date.now() + 30 * 60_000) {
        reject(
          "INVALID_TRANSITION",
          "Teacher-initiated bookings require at least 30 minutes' notice.",
        );
      }

      await assertLessonAvailable(
        transaction,
        teacher.id,
        lesson,
      );

      // Check available capacity.
      const confirmedCount =
        await transaction.lessonBooking.count({
          where: {
            lessonId: lesson.id,
            status: "CONFIRMED",
          },
        });

      if (
        !hasRemainingCapacity(
          lesson.kind,
          lesson.capacity,
          confirmedCount,
        ) ||
        confirmedCount + studentIds.length >
          lesson.capacity
      ) {
        reject(
          "FULL",
          "There is not enough capacity for the selected students.",
        );
      }

      const bookingIds: string[] = [];
      const now = new Date();

      for (const studentId of studentIds) {
        await assertStudentHasNoConflict(
          transaction,
          studentId,
          lesson,
        );

        const existing =
          await transaction.lessonBooking.findUnique({
            where: {
              lessonId_studentId: {
                lessonId: lesson.id,
                studentId,
              },
            },
            select: {
              id: true,
            },
          });

        if (existing) {
          const booking = await lockBooking(
            transaction,
            existing.id,
            lesson.id,
            studentId,
          );

          if (booking.status === "CONFIRMED") {
            reject(
              "ALREADY_EXISTS",
              "A selected student already has a confirmed booking.",
            );
          }

          if (
            !canTransitionBookingStatus(
              booking.status,
              "CONFIRMED",
              "TEACHER",
            )
          ) {
            reject(
              "INVALID_TRANSITION",
              "An existing booking cannot be confirmed.",
            );
          }

          const updated =
            await transaction.lessonBooking.updateMany({
              where: {
                id: booking.id,
                lessonId: lesson.id,
                studentId,
                status: "REQUESTED",
              },
              data: {
                status: "CONFIRMED",
                confirmedAt: now,
              },
            });

          if (updated.count !== 1) {
            reject(
              "CONFLICT",
              "A booking changed. Refresh and try again.",
            );
          }

          bookingIds.push(booking.id);

          continue;
        }

        // Teacher-initiated confirmed booking.
        const booking =
          await transaction.lessonBooking.create({
            data: {
              lessonId: lesson.id,
              studentId,
              status: "CONFIRMED",
              confirmedAt: now,
            },
            select: {
              id: true,
            },
          });

        bookingIds.push(booking.id);
      }

      // Increment the lesson revision once for the batch.
      const updatedLesson =
        await transaction.lesson.updateMany({
          where: {
            id: lesson.id,
            teacherId: teacher.id,
            revision: lesson.revision,
            status: "PUBLISHED",
          },
          data: {
            revision: {
              increment: 1,
            },
          },
        });

      if (updatedLesson.count !== 1) {
        reject(
          "STALE_REVISION",
          "The lesson changed. Refresh and try again.",
        );
      }

      return {
        lessonId: lesson.id,
        revision: lesson.revision + 1,
        bookingIds,
        confirmedCount:
          confirmedCount + bookingIds.length,
      };
    }),
  );
}

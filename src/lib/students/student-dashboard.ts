import { prisma } from "@/lib/prisma";
import { requireStudentWorkspaceAccess } from "./student-workspace";
import { getStudentLessonBookings } from "@/lib/booking/student-lesson-queries";
import { classifyAcademicClass } from "./student-academic-classification";
import { listMyAssignments } from "@/lib/assignments/list-my-assignments";
import { selectContinueLearning } from "./student-dashboard-presentation";
import { getDashboardGreeting } from "@/lib/dashboard/dashboard-date-utils";

function publishedFeedbackWhere(studentId: string, now: Date) {
  return {
    publishedAt: { not: null },
    lessonBooking: {
      studentId,
      status: "CONFIRMED" as const,
      lesson: { kind: "INDIVIDUAL" as const, endsAt: { lt: now } },
    },
  };
}

export async function getStudentPublishedFeedback() {
  const { student } = await requireStudentWorkspaceAccess();
  const records = await prisma.teacherClassAssessment.findMany({
    where: publishedFeedbackWhere(student.id, new Date()),
    select: {
      publishedAt: true,
      lessonBooking: { select: { lesson: { select: { id: true, title: true, timeZone: true } } } },
    },
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
  });
  return records.flatMap(({ publishedAt, lessonBooking: { lesson } }) =>
    publishedAt ? [{ lessonId: lesson.id, title: lesson.title, timeZone: lesson.timeZone, publishedAt: publishedAt.toISOString() }] : [],
  );
}

const feedbackPreviewSelect = {
  publishedAt: true,
  strengths: true,
  areasForImprovement: true,
  nextSteps: true,
  lessonBooking: { select: { lesson: { select: { id: true, title: true, timeZone: true, startsAt: true } } } },
} as const;

type FeedbackPreviewRecord = {
  publishedAt: Date | null;
  strengths: string | null;
  areasForImprovement: string | null;
  nextSteps: string | null;
  lessonBooking: { lesson: { id: string; title: string; timeZone: string; startsAt: Date } };
};

function projectFeedbackPreview(record: FeedbackPreviewRecord) {
  if (!record.publishedAt) return null;
  const { lesson } = record.lessonBooking;
  return {
    lessonId: lesson.id,
    title: lesson.title,
    timeZone: lesson.timeZone,
    lessonDate: lesson.startsAt.toISOString(),
    publishedAt: record.publishedAt.toISOString(),
    strengths: record.strengths?.trim() || null,
    areasForImprovement: record.areasForImprovement?.trim() || null,
    nextSteps: record.nextSteps?.trim() || null,
  };
}

async function getLatestFeedbackPreview(studentId: string, now: Date) {
  const record = await prisma.teacherClassAssessment.findFirst({
    where: publishedFeedbackWhere(studentId, now),
    select: feedbackPreviewSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
  });
  return record ? projectFeedbackPreview(record) : null;
}

export async function getStudentFeedbackPageData() {
  const { student } = await requireStudentWorkspaceAccess();
  const records = await prisma.teacherClassAssessment.findMany({
    where: publishedFeedbackWhere(student.id, new Date()),
    select: feedbackPreviewSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
  });
  return {
    currentFocus: student.currentFocus?.trim() || null,
    feedback: records.flatMap(record => {
      const preview = projectFeedbackPreview(record);
      return preview ? [preview] : [];
    }),
  };
}

export async function getStudentDashboard() {
  const { student, user } = await requireStudentWorkspaceAccess();
  const now = new Date();
  const [bookings, latestFeedback, assignments] = await Promise.all([
    getStudentLessonBookings(),
    getLatestFeedbackPreview(student.id, now),
    listMyAssignments(),
  ]);
  const classified = bookings.map(({ status, lesson }) => ({
    lesson,
    classification: classifyAcademicClass({
      status: lesson.status, bookingStatus: status,
      startsAt: new Date(lesson.startsAt), endsAt: new Date(lesson.endsAt),
    }, now),
  }));
  const upcoming = classified.filter(item => item.classification === "upcoming")
    .sort((a, b) => Date.parse(a.lesson.startsAt) - Date.parse(b.lesson.startsAt) || a.lesson.id.localeCompare(b.lesson.id));
  const name = student.preferredName?.trim() || student.name.trim() || user.name;
  return {
    preferredName: name,
    greeting: getDashboardGreeting(name, student.timeZone, now).greeting,
    currentFocus: student.currentFocus?.trim() || null,
    timeZone: student.timeZone,
    classes: {
      completed: classified.filter(item => item.classification === "completed").length,
      upcoming: upcoming.length,
      nextClass: upcoming[0]?.lesson ?? null,
    },
    latestFeedback,
    continueLearning: assignments.success ? selectContinueLearning(assignments.data) : null,
    learningUnavailable: !assignments.success,
  };
}

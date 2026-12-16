import { prisma } from "@/lib/prisma";
import { requireStudentWorkspaceAccess } from "./student-workspace";
import { getStudentLessonBookings } from "@/lib/booking/student-lesson-queries";
import { classifyAcademicClass } from "./student-academic-classification";
import { getDashboardGreeting } from "@/lib/dashboard/dashboard-date-utils";

export async function getStudentPublishedFeedback() {
  const { student } = await requireStudentWorkspaceAccess();
  const records = await prisma.teacherClassAssessment.findMany({
    where: {
      publishedAt: { not: null },
      lessonBooking: {
        studentId: student.id,
        status: "CONFIRMED",
        lesson: { kind: "INDIVIDUAL", endsAt: { lt: new Date() } },
      },
    },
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

export async function getStudentDashboard() {
  const { student, user } = await requireStudentWorkspaceAccess();
  const now = new Date();
  const [bookings, feedback] = await Promise.all([
    getStudentLessonBookings(),
    getStudentPublishedFeedback(),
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
    classes: {
      completed: classified.filter(item => item.classification === "completed").length,
      upcoming: upcoming.length,
      nextClass: upcoming[0]?.lesson ?? null,
    },
    latestFeedback: feedback[0] ?? null,
  };
}

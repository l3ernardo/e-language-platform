import { expirePendingBookingRequestsForTeacher } from "@/lib/booking/booking-expiry";
import { Suspense } from "react";
import { classifyAcademicClass } from "@/lib/students/student-academic-classification";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { getStudentLessonBookings } from "@/lib/booking/student-lesson-queries";
import { MyClassesDashboard } from "./my-classes-dashboard";

async function StudentLessonsContent() {
  const { student } = await requireStudentWorkspaceAccess();
  if (student.teacherId) await expirePendingBookingRequestsForTeacher(student.teacherId);
  const bookings = await getStudentLessonBookings();
  const now = new Date();

  const classify = (booking: (typeof bookings)[number]) => {
    const hasEnded = Date.parse(booking.lesson.endsAt) <= now.getTime();
    if (booking.status === "CONFIRMED" && booking.lesson.status === "PUBLISHED" && hasEnded) {
      return "completed" as const;
    }
    return classifyAcademicClass({
      status: booking.lesson.status,
      bookingStatus: booking.status,
      startsAt: new Date(booking.lesson.startsAt),
      endsAt: new Date(booking.lesson.endsAt),
    }, now);
  };

  const confirmedUpcoming = bookings
    .filter((booking) => classify(booking) === "upcoming" || classify(booking) === "ongoing")
    .sort((a, b) => Date.parse(a.lesson.startsAt) - Date.parse(b.lesson.startsAt) || a.lesson.id.localeCompare(b.lesson.id));
  const pendingBookings = bookings
    .filter((booking) => classify(booking) === "pending")
    .sort((a, b) => Date.parse(a.lesson.startsAt) - Date.parse(b.lesson.startsAt));
  const completedBookings = bookings.filter((booking) => classify(booking) === "completed");
  const activeBookingIds = new Set([...confirmedUpcoming, ...pendingBookings].map((booking) => booking.id));
  const historicalBookings = bookings
    .filter((booking) => !activeBookingIds.has(booking.id))
    .sort((a, b) => Date.parse(b.lesson.startsAt) - Date.parse(a.lesson.startsAt));

  return (
    <MyClassesDashboard
      studentName={student.preferredName?.trim() || student.name}
      teacherName={student.teacher?.name ?? null}
      timeZone={student.timeZone}
      nextClass={confirmedUpcoming.find((booking) => classify(booking) === "upcoming") ?? null}
      upcomingBookings={[...confirmedUpcoming.filter((booking) => booking.id !== confirmedUpcoming.find((item) => classify(item) === "upcoming")?.id), ...pendingBookings]
        .sort((a, b) => Date.parse(a.lesson.startsAt) - Date.parse(b.lesson.startsAt))}
      completedBookings={completedBookings}
      historicalBookings={historicalBookings}
    />
  );
}

export default function StudentLessonsPage() {
  return (
    <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading your classes...</p>}>
      <StudentLessonsContent />
    </Suspense>
  );
}

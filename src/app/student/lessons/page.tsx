import { Suspense } from "react";
import { classifyAcademicClass } from "@/lib/students/student-academic-classification";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { getAvailableStudentLessons, getStudentLessonBookings } from "@/lib/booking/student-lesson-queries";
import { NextLiveClass } from "../components/dashboard/student-dashboard-grid";
import { StudentLink, StudentMetric, StudentPage } from "../components/student-page-ui";
import { AvailableLessons, BookingList } from "./lesson-list";

async function StudentLessonsContent() {
  const { student } = await requireStudentWorkspaceAccess();
  const [bookings, availableLessons] = await Promise.all([getStudentLessonBookings(), getAvailableStudentLessons()]);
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
  const upcomingBookings = bookings.filter(booking => classify(booking) === "upcoming")
    .sort((a, b) => Date.parse(a.lesson.startsAt) - Date.parse(b.lesson.startsAt) || a.lesson.id.localeCompare(b.lesson.id));
  const ongoingBookings = bookings.filter(booking => classify(booking) === "ongoing");
  const pendingBookings = bookings.filter(booking => classify(booking) === "pending");
  const completedBookings = bookings.filter(booking => classify(booking) === "completed");
  const activeBookingIds = new Set([...ongoingBookings, ...upcomingBookings, ...pendingBookings].map(booking => booking.id));
  const historicalBookings = bookings.filter(booking => !activeBookingIds.has(booking.id))
    .sort((a, b) => Date.parse(b.lesson.startsAt) - Date.parse(a.lesson.startsAt));
  const nextClass = upcomingBookings[0]?.lesson;
  const timeZone = student.timeZone;

  return (
    <StudentPage title="My Classes" description="Manage your learning schedule, track booking requests and discover upcoming lessons." icon="calendar">
      <dl aria-label="Lesson summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StudentMetric label="Classes held" value={completedBookings.length} description="Completed lessons" tone="violet" />
        <StudentMetric label="Attended" value={completedBookings.filter((booking) => booking.attendanceStatus === "ATTENDED").length} description="Teacher recorded" tone="green" />
        <StudentMetric label="Missed" value={completedBookings.filter((booking) => booking.attendanceStatus === "MISSED").length} description="Teacher recorded" tone="amber" />
        <StudentMetric label="Upcoming" value={upcomingBookings.length} description="Confirmed lessons" />
        <StudentMetric label="Pending" value={pendingBookings.length} description="Awaiting confirmation" tone="amber" />
        <StudentMetric label="Available" value={availableLessons.length} description="Published lessons" />
      </dl>
      <nav aria-label="Class sections" className="flex flex-wrap gap-2">
        <StudentLink href="/student/lessons/booking">Book a class</StudentLink>
        <StudentLink href="#available-lessons">Available classes</StudentLink>
        <StudentLink href="#lesson-history">Class history</StudentLink>
      </nav>
      {ongoingBookings.length > 0 && <BookingList title="Ongoing lessons" description="Your classes in progress." bookings={ongoingBookings} emptyMessage="" timeZone={timeZone} now={now} />}
      {nextClass && <NextLiveClass nextClass={nextClass} timeZone={timeZone} />}
      <BookingList id="upcoming-lessons" title={nextClass ? "Other upcoming lessons" : "Upcoming lessons"} bookings={nextClass ? upcomingBookings.slice(1) : upcomingBookings} emptyMessage={nextClass ? "No other upcoming confirmed lessons." : "You have no upcoming confirmed lessons."} timeZone={timeZone} now={now} />
      <BookingList title="Pending requests" description="Booking requests awaiting your teacher’s decision." bookings={pendingBookings} emptyMessage="You have no pending booking requests." timeZone={timeZone} now={now} />
      <AvailableLessons lessons={availableLessons} timeZone={timeZone} />
      <BookingList id="lesson-history" title="Lesson history" description="Your previous lessons and booking records." bookings={historicalBookings} emptyMessage="Your lesson history will appear here." timeZone={timeZone} now={now} />
    </StudentPage>
  );
}

export default function StudentLessonsPage() {
  return (
    <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading your lessons...</p>}>
      <StudentLessonsContent />
    </Suspense>
  );
}

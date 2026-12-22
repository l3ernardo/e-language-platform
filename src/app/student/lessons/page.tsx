
import { Suspense } from "react";
import { classifyAcademicClass } from "@/lib/students/student-academic-classification";

import {
  getAvailableStudentLessons,
  getStudentLessonBookings,
} from "@/lib/booking/student-lesson-queries";

import {
  AvailableLessons,
  BookingList,
} from "./lesson-list";

type SummaryCardProps = {
  label: string;
  value: number;
  description: string;
};

function SummaryCard({
  label,
  value,
  description,
}: SummaryCardProps) {
  return (
    <div className="space-y-2 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm font-medium text-brand-muted dark:text-neutral-400">
        {label}
      </p>

      <p className="text-3xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
        {value}
      </p>

      <p className="text-xs text-brand-muted dark:text-neutral-400">
        {description}
      </p>
    </div>
  );
}

async function StudentLessonsContent() {
  const [bookings, availableLessons] =
    await Promise.all([
      getStudentLessonBookings(),
      getAvailableStudentLessons(),
    ]);

  const now = new Date();

  const classify = (booking: (typeof bookings)[number]) => classifyAcademicClass({
    status: booking.lesson.status,
    bookingStatus: booking.status,
    startsAt: new Date(booking.lesson.startsAt),
    endsAt: new Date(booking.lesson.endsAt),
  }, now);
  const upcomingBookings = bookings.filter(booking => classify(booking) === "upcoming");
  const ongoingBookings = bookings.filter(booking => classify(booking) === "ongoing");
  const pendingBookings = bookings.filter(booking => classify(booking) === "pending");
  const completedBookings = bookings.filter(booking => classify(booking) === "completed");

  const activeBookingIds = new Set([
    ...ongoingBookings.map(booking => booking.id),
    ...upcomingBookings.map(
      (booking) => booking.id,
    ),
    ...pendingBookings.map(
      (booking) => booking.id,
    ),
  ]);

  const historicalBookings = bookings
    .filter(
      (booking) =>
        !activeBookingIds.has(booking.id),
    )
    .sort(
      (left, right) =>
        new Date(right.lesson.startsAt).getTime() -
        new Date(left.lesson.startsAt).getTime(),
    );

  return (
    <div className="max-w-6xl space-y-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          My Classes
        </h2>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Manage your learning schedule, track
          booking requests and discover upcoming
          lessons.
        </p>
      </header>

      <section
        aria-label="Lesson summary"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <SummaryCard
          label="Upcoming"
          value={upcomingBookings.length}
          description="Confirmed lessons"
        />

        <SummaryCard
          label="Pending"
          value={pendingBookings.length}
          description="Awaiting confirmation"
        />

        <SummaryCard
          label="Completed"
          value={completedBookings.length}
          description="Completed lessons"
        />

        <SummaryCard
          label="Available"
          value={availableLessons.length}
          description="Published lessons"
        />
      </section>

      {ongoingBookings.length > 0 && <BookingList title="Ongoing lessons" description="Your classes in progress." bookings={ongoingBookings} emptyMessage="" />}
      <BookingList
        title="Upcoming lessons"
        description="Your confirmed and scheduled lessons."
        bookings={upcomingBookings}
        emptyMessage="You have no upcoming confirmed lessons."
      />

      <BookingList
        title="Pending requests"
        description="Booking requests awaiting your teacher's decision."
        bookings={pendingBookings}
        emptyMessage="You have no pending booking requests."
      />

      <AvailableLessons
        lessons={availableLessons}
      />

      <BookingList
        title="Lesson history"
        description="Your previous lessons and booking records."
        bookings={historicalBookings}
        emptyMessage="Your lesson history will appear here."
      />
    </div>
  );
}

export default function StudentLessonsPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="p-6 text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading your lessons...
        </div>
      }
    >
      <StudentLessonsContent />
    </Suspense>
  );
}

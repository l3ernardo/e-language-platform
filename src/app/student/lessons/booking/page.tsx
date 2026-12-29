import Link from "next/link";

import { getStudentBookableAvailability } from "@/lib/booking/student-booking-availability";
import { StudentBookingExperience } from "./student-booking-experience";

export default async function StudentBookingPage() {
  const availability = await getStudentBookableAvailability();

  return (
    <main className="@container mx-auto min-w-0 max-w-5xl space-y-6">
      <Link href="/student/lessons" className="inline-flex min-h-10 items-center text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100">
        &larr; Back to My Classes
      </Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">Book a class</h1>
        <p className="max-w-3xl text-sm leading-6 text-brand-muted dark:text-neutral-400">Choose a date and available time with your assigned teacher. Your request will remain pending until your teacher approves it.</p>
      </header>
      <StudentBookingExperience availability={availability} />
    </main>
  );
}

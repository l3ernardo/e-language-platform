import { Suspense } from "react";
import { getStudentBookableAvailability } from "@/lib/booking/student-booking-availability";
import { StudentBookingExperience } from "./student-booking-experience";

async function StudentBookingContent() {
  const availability = await getStudentBookableAvailability();
  return <StudentBookingExperience availability={availability}/>;
}

export default function StudentBookingPage() {
  return <Suspense fallback={<p role="status" className="text-sm text-brand-muted">Loading available classes...</p>}><StudentBookingContent/></Suspense>;
}

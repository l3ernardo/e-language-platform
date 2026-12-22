import { Suspense } from "react";
import { getStudentDashboard } from "@/lib/students/student-dashboard";
import { StudentDashboardGrid } from "./components/dashboard/student-dashboard-grid";

async function StudentOverview() {
  const data = await getStudentDashboard();

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h2 className="break-words text-2xl font-semibold tracking-tight text-brand-deep-navy sm:text-3xl dark:text-neutral-100">
          {data.greeting}
        </h2>
        <p className="text-sm leading-6 text-brand-muted sm:text-base dark:text-neutral-400">
          Every conversation takes you a little further.
        </p>
      </header>
      <StudentDashboardGrid data={data} />
    </div>
  );
}

export default function StudentOverviewPage() {
  return (
    <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading overview...</p>}>
      <StudentOverview />
    </Suspense>
  );
}
